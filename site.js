(() => {
  const root = document.documentElement;
  const menu = document.querySelector('.languages');
  const links = [...menu.querySelectorAll('[data-locale]')];
  const preference = 'stilldue-language';
  const linkFor = lang => links.find(link => link.dataset.locale === lang);

  function browserLanguage() {
    for (const tag of navigator.languages || [navigator.language]) {
      if (/^zh(-|$)/i.test(tag)) {
        const traditional = !/-Hans/i.test(tag) && /-(Hant|TW|HK|MO)(-|$)/i.test(tag);
        return traditional ? 'zh-Hant' : 'zh-Hans';
      }
      if (/^(ja|en)(-|$)/i.test(tag)) return tag.slice(0, 2).toLowerCase();
    }
    return 'en';
  }

  function remember(lang) {
    try { localStorage.setItem(preference, lang); } catch { /* Storage is optional. */ }
  }

  // Keep old #zh-Hant, #zh-Hans, #ja and #en links usable.
  const explicitEnglish = new URLSearchParams(location.search).get('lang') === 'en';
  const legacy = linkFor(location.hash.slice(1));
  if (legacy) {
    remember(legacy.dataset.locale);
    if (legacy.lang !== root.lang) {
      const url = new URL(legacy.href);
      url.search = location.search;
      location.replace(url);
      return;
    }
  }

  linkFor(root.lang).setAttribute('aria-current', 'page');
  const note = document.getElementById('pin-a-note');
  if (note && location.hash === '#pin-a-note') {
    note.open = true;
    links.forEach(link => { link.hash = location.hash; });
  }
  links.forEach(link => link.addEventListener('click', () => remember(link.lang)));
  // Keep every language URL stable. Offer a shortcut on the default English pages.
  if (root.lang === 'en' && !explicitEnglish && !legacy) {
    let saved;
    try { saved = localStorage.getItem(preference); } catch { /* Private browsing. */ }
    const preferred = linkFor(saved) || linkFor(browserLanguage());
    if (preferred && preferred.lang !== root.lang) {
      const shortcut = document.createElement('a');
      shortcut.className = 'language-shortcut';
      shortcut.lang = shortcut.hreflang = preferred.lang;
      shortcut.textContent = preferred.textContent;
      shortcut.href = preferred.href;
      if (location.hash) shortcut.hash = location.hash;
      shortcut.addEventListener('click', () => remember(shortcut.lang));
      menu.before(shortcut);
    }
  }
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });

  const date = root.dataset.launchEnd;
  if (!date) return;
  // This is the first local day at regular price, never a UTC date string.
  const [year, month, day] = date.split('-').map(Number);
  const slots = document.querySelectorAll('[data-offer]');
  let timer;
  function refreshOffer() {
    clearTimeout(timer);
    const remaining = new Date(year, month - 1, day).getTime() - Date.now();
    const active = remaining > 0;
    for (const slot of slots) {
      const offer = slot.querySelector('.launch, .price');
      if (active && !offer) {
        slot.append(slot.querySelector('template').content.cloneNode(true));
      } else if (!active && offer) {
        offer.remove();
      }
      slot.hidden = !active;
    }
    // Recheck on wake, back navigation and time-zone changes. No network call.
    if (active) timer = setTimeout(refreshOffer, Math.min(remaining, 3600000));
  }
  refreshOffer();
  window.addEventListener('pageshow', refreshOffer);
  document.addEventListener('visibilitychange', refreshOffer);
})();
