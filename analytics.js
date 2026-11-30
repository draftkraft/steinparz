/* Basic consent mode: no Google requests or events before an explicit opt-in. */
(() => {
  const id = document.querySelector('meta[name="ga-measurement-id"]')?.content;
  if (!/^G-[A-Z0-9]+$/.test(id || '')) return;
  // Owner devices opt out with /?internal=1 (undo with /?internal=0): no consent banner, no requests, no events.
  try {
    const flag = new URLSearchParams(location.search || '').get('internal');
    if (flag === '1') localStorage.setItem('teichhof-internal', '1');
    if (flag === '0') localStorage.removeItem('teichhof-internal');
    if (localStorage.getItem('teichhof-internal') === '1') return;
  } catch (_) { /* Without storage the opt-out cannot apply. */ }
  const container = document.querySelector('meta[name="gtm-container-id"]')?.content;
  // Google Ads conversion for contact enquiries, as AW-<id>/<label>. It is only used after the explicit Ads consent.
  const adsConversion = document.querySelector('meta[name="ads-conversion"]')?.content || '';
  const adsId = /^AW-\d+\/[\w-]+$/.test(adsConversion) ? adsConversion.split('/')[0] : '';
  const language = document.documentElement.lang || 'de';
  const messages = {
    de: ['Besuchsstatistik', 'Mit deiner Zustimmung verwenden wir Google Analytics, um Seitenaufrufe und Aktionen wie Buchungsklicks, Galerie und Navigation zu verstehen. Dabei werden Cookies und Geräteinformationen verarbeitet. Die Datenverarbeitung erfolgt durch Google, gegebenenfalls auch in den USA. Du kannst deine Auswahl jederzeit unten über „Analytics“ ändern.', 'Alle akzeptieren', 'Nur notwendige', 'Google-Datenschutz', 'Mit „Alle akzeptieren“ erlaubst du zusätzlich, dass Google Ads misst, ob Besuche aus unseren Anzeigen zu Anfragen oder Buchungen führen (Werbe-Cookies, Daten gehen an Google). Keine Anzeigenpersonalisierung.'],
    en: ['Visitor analytics', 'With your permission, we use Google Analytics to understand page views and actions such as booking clicks, gallery use and navigation. Cookies and device information are processed by Google, potentially in the USA. Change your choice anytime via “Analytics” below.', 'Accept all', 'Necessary only', 'Google privacy', 'With “Accept all” you also allow Google Ads to measure whether visits from our ads lead to enquiries or bookings (advertising cookies, data is sent to Google). No ad personalization.'],
    it: ['Statistiche delle visite', 'Con il tuo consenso utilizziamo Google Analytics per analizzare visite, clic di prenotazione, galleria e navigazione. Google tratta cookie e informazioni sul dispositivo, anche negli USA. Puoi modificare la scelta in qualsiasi momento tramite “Analytics” in basso.', 'Accetta tutto', 'Solo necessari', 'Privacy Google', 'Con «Accetta tutto» consenti inoltre a Google Ads di misurare se le visite dai nostri annunci portano a richieste o prenotazioni (cookie pubblicitari, dati inviati a Google). Nessuna personalizzazione degli annunci.'],
    fr: ['Statistiques de visite', 'Avec votre accord, Google Analytics mesure les visites, clics de réservation, la galerie et la navigation. Google traite des cookies et informations sur votre appareil, éventuellement aux États-Unis. Modifiez votre choix à tout moment via « Analytics » en bas de page.', 'Tout accepter', 'Nécessaires uniquement', 'Confidentialité Google', 'Avec « Tout accepter », vous autorisez en plus Google Ads à mesurer si les visites issues de nos annonces mènent à des demandes ou à des réservations (cookies publicitaires, données transmises à Google). Pas de personnalisation des annonces.'],
    sl: ['Statistika obiskov', 'Z vašim soglasjem Google Analytics meri obiske, klike za rezervacije, galerijo in navigacijo. Google obdeluje piškotke in podatke o napravi, lahko tudi v ZDA. Izbiro lahko kadar koli spremenite prek možnosti »Analytics« na dnu strani.', 'Sprejmi vse', 'Samo nujno', 'Zasebnost Google', 'Z »Sprejmi vse« dodatno dovolite Google Ads merjenje, ali obiski iz naših oglasov vodijo do povpraševanj ali rezervacij (oglasni piškotki, podatki se pošljejo Googlu). Brez personalizacije oglasov.'],
    hu: ['Látogatási statisztikák', 'Hozzájárulásoddal a Google Analytics méri az oldalmegtekintéseket, foglalási kattintásokat, a galéria használatát és a navigációt. A Google sütiket és eszközadatokat kezel, esetleg az USA-ban is. A döntésedet bármikor módosíthatod az oldal alján az „Analytics” gombbal.', 'Mindet elfogadom', 'Csak a szükségesek', 'Google adatvédelem', 'A „Mindet elfogadom” gombbal engedélyezed azt is, hogy a Google Ads mérje, hogy a hirdetéseinkből érkező látogatások ajánlatkéréshez vagy foglaláshoz vezetnek-e (hirdetési sütik, az adatok a Google-hoz kerülnek). Hirdetésszemélyre szabás nélkül.'],
    cs: ['Statistiky návštěv', 'S vaším souhlasem Google Analytics měří návštěvy, kliknutí na rezervaci, galerii a navigaci. Google zpracovává cookies a údaje o zařízení, případně i v USA. Volbu můžete kdykoli změnit pomocí „Analytics“ v zápatí.', 'Přijmout vše', 'Pouze nezbytné', 'Soukromí Google', 'Tlačítkem „Přijmout vše“ navíc povolujete službě Google Ads měřit, zda návštěvy z našich reklam vedou k poptávkám nebo rezervacím (reklamní cookies, data se odesílají Googlu). Bez personalizace reklam.'],
    sk: ['Štatistiky návštev', 'S vaším súhlasom Google Analytics meria návštevy, kliknutia na rezerváciu, galériu a navigáciu. Google spracúva cookies a údaje o zariadení, prípadne aj v USA. Voľbu môžete kedykoľvek zmeniť cez „Analytics“ v päte.', 'Prijať všetko', 'Iba nevyhnutné', 'Súkromie Google', 'Tlačidlom „Prijať všetko“ navyše povoľujete službe Google Ads merať, či návštevy z našich reklám vedú k dopytom alebo rezerváciám (reklamné cookies, dáta sa odosielajú Googlu). Bez personalizácie reklám.'],
  };
  const copy = messages[language] || messages.en;
  const key = 'teichhof-analytics-consent-v1';
  let choice = null;
  try { choice = localStorage.getItem(key); } catch (_) { /* Ask each visit if storage is unavailable. */ }
  const adsKey = 'teichhof-ads-consent-v1';
  let adsChoice = null;
  try { adsChoice = localStorage.getItem(adsKey); } catch (_) { /* Ads stay off if storage is unavailable. */ }
  let started = false;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  // Ads measurement is only granted by the explicit "Accept all" click. Personalization stays denied.
  function applyAds() {
    if (adsChoice === 'granted') gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted' });
  }
  // Only campaign parameters are kept in the reported URL, so paid and tagged visits are attributed correctly.
  // The Google Ads click ID is added only after the explicit Ads measurement consent. Nothing else from the query string is sent.
  function reportedLocation() {
    const source = new URLSearchParams(location.search || ''), kept = new URLSearchParams();
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(name => {
      const value = source.get(name);
      if (value && /^[\w.\-{}%+ ]{1,100}$/.test(value)) kept.set(name, value);
    });
    const click = source.get('gclid');
    if (adsChoice === 'granted' && click && /^[\w-]{10,200}$/.test(click)) kept.set('gclid', click);
    const query = kept.toString();
    return location.origin + location.pathname + (query ? '?' + query : '');
  }
  // The Google Ads destination is configured once, and only with Ads consent; without it no Ads request is made.
  let adsStarted = false;
  function startAds() {
    if (adsStarted || !started || !adsId || adsChoice !== 'granted') return;
    adsStarted = true;
    gtag('config', adsId, { page_location: reportedLocation(), allow_ad_personalization_signals: false });
  }
  // With Ads consent the ad click ID travels with a booking search to the booking page (booking-directly.com),
  // so a booking made there can be attributed to the ad. It comes from the address or from Google's own Ads cookie.
  function clickId() {
    if (choice !== 'granted' || adsChoice !== 'granted') return '';
    const fromUrl = new URLSearchParams(location.search || '').get('gclid') || '';
    const fromCookie = ((document.cookie || '').match(/(?:^|;\s*)_gcl_aw=GCL\.\d+\.([\w-]+)/) || [])[1] || '';
    const value = fromUrl || fromCookie;
    return /^[\w-]{10,200}$/.test(value) ? value : '';
  }
  function passClickId(form) {
    const id = clickId();
    let input = form.querySelector('input[name="gclid"]');
    if (!id) { input?.remove(); return; }
    if (!input) { input = document.createElement('input'); input.type = 'hidden'; input.name = 'gclid'; form.append(input); }
    input.value = id;
  }
  function start() {
    gtag('consent', 'update', { analytics_storage: 'granted' });
    applyAds();
    if (started) return;
    started = true;
    gtag('js', new Date());
    gtag('config', id, {
      page_location: reportedLocation(),
      page_referrer: document.referrer ? new URL(document.referrer).origin : '',
      allow_google_signals: false, allow_ad_personalization_signals: false,
      language,
    });
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.append(tag);
    // The Google tag container (for Google Ads) loads only after opt-in, under the same default-denied consent state.
    if (/^GTM-[A-Z0-9]+$/.test(container || '')) {
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      const manager = document.createElement('script');
      manager.async = true;
      manager.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(container);
      document.head.append(manager);
    }
    startAds();
  }
  function track(name, data = {}) {
    if (choice !== 'granted') return;
    gtag('event', name, { ...data, page_language: language, transport_type: 'beacon' });
  }
  const panel = document.createElement('section');
  panel.className = 'analytics-consent';
  panel.setAttribute('aria-labelledby', 'analytics-title');
  panel.hidden = true;
  const title = document.createElement('h2'); title.id = 'analytics-title'; title.textContent = copy[0];
  const description = document.createElement('p'); description.textContent = copy[1];
  const privacy = document.createElement('a'); privacy.href = 'https://policies.google.com/privacy'; privacy.textContent = copy[4]; privacy.target = '_blank'; privacy.rel = 'noopener';
  // "Accept all" is one explicit, unticked-by-default choice: the text names the Ads measurement and both buttons look the same.
  const adsOption = document.createElement('p'); adsOption.className = 'analytics-consent-ads'; adsOption.textContent = copy[5] || messages.en[5];
  const actions = document.createElement('div');
  const accept = document.createElement('button'); accept.textContent = copy[2];
  const decline = document.createElement('button'); decline.textContent = copy[3];
  actions.append(accept, decline); panel.append(title, description, privacy, adsOption, actions); document.body.append(panel);
  const settings = document.createElement('button'); settings.className = 'analytics-settings'; settings.textContent = 'Analytics';
  (document.querySelector('footer .footer-bottom') || document.querySelector('footer') || document.body).append(settings);
  settings.addEventListener('click', () => { panel.hidden = false; accept.focus({ preventScroll: true }); });
  function clearCookies(pattern) {
    document.cookie.split(';').forEach(cookie => {
      const name = cookie.split('=')[0].trim();
      if (!pattern.test(name)) return;
      const domains = location.hostname.split('.');
      document.cookie = `${name}=; Max-Age=0; path=/`;
      for (let i = 0; i < domains.length - 1; i++) document.cookie = `${name}=; Max-Age=0; path=/; domain=.${domains.slice(i).join('.')}`;
    });
  }
  function choose(value) {
    const nextAds = value === 'granted' ? 'granted' : 'denied';
    const withdrawing = choice === 'granted' && value === 'denied';
    const withdrawingAds = adsChoice === 'granted' && nextAds === 'denied';
    choice = value;
    adsChoice = nextAds;
    try { localStorage.setItem(key, value); localStorage.setItem(adsKey, nextAds); } catch (_) { /* Consent still applies to this page. */ }
    panel.hidden = true;
    if (value === 'granted') { start(); applyAds(); startAds(); }
    else gtag('consent', 'update', { analytics_storage: 'denied' });
    if (nextAds === 'denied') {
      gtag('consent', 'update', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      // Ads cookies (_gcl_*, _gac_*) are removed whenever ads measurement is off or withdrawn.
      clearCookies(/^(?:_gcl_|_gac_)/);
    }
    if (value === 'denied') clearCookies(/^_ga(?:_|$)/);
    if (withdrawing || withdrawingAds) location.reload();
    settings.focus({ preventScroll: true });
  }
  accept.addEventListener('click', () => choose('granted'));
  decline.addEventListener('click', () => choose('denied'));
  if (choice === 'granted') start();
  else if (choice !== 'denied') panel.hidden = false;

  // Delegation automatically covers future links and buttons, without sending free-form input.
  document.addEventListener('click', event => {
    const control = event.target.closest('a, button');
    if (!control || panel.contains(control) || control === settings) return;
    const section = control.closest('section');
    const position = control.matches('.header-cta') ? 'header_cta' : section?.id || [...(section?.classList || [])][0] || (control.closest('header') ? 'header' : 'footer');
    const data = { action_location: position, action_name: control.id || [...control.classList][0] || control.tagName.toLowerCase() };
    if (control.matches('[data-photo]')) {
      track('gallery_open', { ...data, image_name: control.dataset.photo.split('/').pop() });
    } else if (control.matches('a')) {
      const url = new URL(control.href, location.href);
      if (/^(mailto:|tel:)$/.test(url.protocol)) {
        track('contact_click', { ...data, contact_type: url.protocol.slice(0, -1) });
      } else if (url.hostname.endsWith('airbnb.de') || url.hostname.endsWith('airbnb.com') || url.hostname.endsWith('booking.com')) {
        track(url.hash === '#reviews' ? 'reviews_click' : 'booking_click', { ...data, link_domain: url.hostname });
      } else if (url.origin !== location.origin) {
        track('outbound_click', { ...data, link_domain: url.hostname });
      } else {
        track('navigation_click', { ...data, destination: url.pathname + url.hash });
      }
    } else {
      track(control.matches('.menu-toggle') ? 'menu_toggle' : control.matches('.photo-prev,.photo-next') ? 'gallery_navigate' : 'button_click', {
        ...data, action_name: control.id || [...control.classList][0] || 'button',
        ...(control.matches('.menu-toggle') ? { expanded: control.getAttribute('aria-expanded') } : {}),
      });
    }
  });
  document.addEventListener('change', event => {
    if (event.target.closest('.contact-form')) track('contact_form_change', { action_location: 'kontakt' });
    if (event.target.closest('.booking-search')) track('booking_widget_change', { action_location: 'buchen', action_name: 'availability_change' });
    if (event.target.matches('.language-select')) track('language_change', { destination: event.target.value });
  }, true);
  document.addEventListener('submit', event => {
    if (event.target.matches('.contact-form')) {
      track('contact_submit', { action_location: 'kontakt', contact_type: 'form' });
      // Ads conversion: no form values are sent, only the conversion itself.
      if (choice === 'granted' && adsChoice === 'granted' && adsStarted) gtag('event', 'conversion', { send_to: adsConversion, transport_type: 'beacon' });
    }
    const search = event.target.closest('.booking-search');
    if (search) {
      track('booking_search', { action_location: 'buchen', booking_provider: 'freetobook' });
      passClickId(search);
    }
  }, true);
  document.querySelectorAll('.faq details').forEach((details, index) => {
    details.addEventListener('toggle', () => track('faq_toggle', { question_index: index + 1, expanded: details.open }));
  });
  document.querySelector('dialog')?.addEventListener('close', () => track('gallery_close'));
  document.addEventListener('keydown', event => {
    if (document.querySelector('dialog[open]') && ['ArrowLeft', 'ArrowRight'].includes(event.key)) track('gallery_navigate', { action_name: event.key });
  });
  const milestones = new Set();
  let scrollQueued = false;
  addEventListener('scroll', () => {
    if (scrollQueued || choice !== 'granted') return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      const height = document.documentElement.scrollHeight - innerHeight;
      if (height <= 0) return;
      const percent = Math.min(100, Math.round(scrollY / height * 100));
      [25, 50, 75, 90].forEach(value => {
        if (percent >= value && !milestones.has(value)) {
          milestones.add(value);
          track('scroll_depth', { percent_scrolled: value });
        }
      });
    });
  }, { passive: true });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting && choice === 'granted') {
        const section = entry.target;
        track('section_view', { section_name: section.id || [...section.classList][0] });
        observer.unobserve(section);
      }
    }), { threshold: .25 });
    document.querySelectorAll('main > section').forEach(section => observer.observe(section));
  }
})();
