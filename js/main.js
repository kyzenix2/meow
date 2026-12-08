/* ── site config ─────────────────────────────────────────── */
const TOKEN_NAME = 'MEOWL';
const TICKER = '$MEOWL';
const CHAIN = 'Ethereum';   // Ethereum mainnet (chain ID 1)
const CONTRACT_ADDRESS = '0xa57b836bf7a8a0fbcccbfca6a8ca38fbbae5e043';
const BUY_URL = 'https://app.uniswap.org/swap?chain=ethereum&inputCurrency=NATIVE&outputCurrency=' + CONTRACT_ADDRESS;
const X_URL = 'https://x.com/MEOWL_MEME';

const CHART_URL = 'https://dexscreener.com/ethereum/' + CONTRACT_ADDRESS;
const EXPLORER_URL = 'https://etherscan.io/token/' + CONTRACT_ADDRESS;
const STATS_API = 'https://api.dexscreener.com/tokens/v1/ethereum/' + CONTRACT_ADDRESS;

const TAPE_A = ['Half cat', 'Half owl', TICKER, 'Meow? Hoot?', 'Ethereum', 'Whiskers + wings', TICKER];
const TAPE_B = ['Verify the CA', TICKER + ' · ' + CHAIN, 'Meme coin · not financial advice', 'Cat or owl? Yes.', 'Always DYOR'];

/* ── helpers ─────────────────────────────────────────────── */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (new URLSearchParams(location.search).has('static')) document.documentElement.classList.add('static');

/* ── config → DOM ────────────────────────────────────────── */
function applyConfig() {
  $$('[data-token]').forEach((e) => (e.textContent = TOKEN_NAME));
  $$('[data-ticker]').forEach((e) => (e.textContent = TICKER));
  $$('[data-chain]').forEach((e) => (e.textContent = CHAIN));

  const hasCA = !!CONTRACT_ADDRESS;
  const short = hasCA ? CONTRACT_ADDRESS.slice(0, 6) + '…' + CONTRACT_ADDRESS.slice(-4) : '';
  $$('[data-ca]').forEach((e) => (e.textContent = hasCA ? CONTRACT_ADDRESS : 'Coming soon'));
  $$('[data-ca-short]').forEach((e) => (e.textContent = hasCA ? short : 'Coming soon'));
  $$('.ca-box').forEach((b) => b.classList.toggle('is-empty', !hasCA));
  $$('[data-copy]').forEach((b) => (b.disabled = !hasCA));

  const buy = BUY_URL || (hasCA ? `https://app.uniswap.org/swap?chain=ethereum&outputCurrency=${CONTRACT_ADDRESS}` : '');
  $$('[data-buy]').forEach((a) => {
    if (buy) { a.href = buy; a.target = '_blank'; a.rel = 'noopener'; }
    else { a.removeAttribute('href'); a.classList.add('is-soon'); a.setAttribute('aria-disabled', 'true'); }
  });
  $$('[data-chart]').forEach((a) => {
    if (hasCA) { a.href = CHART_URL; a.target = '_blank'; a.rel = 'noopener'; a.hidden = false; } else a.hidden = true;
  });
  $$('[data-explorer]').forEach((a) => {
    if (hasCA) { a.href = EXPLORER_URL; a.target = '_blank'; a.rel = 'noopener'; } else a.hidden = true;
  });
  $$('[data-x]').forEach((a) => {
    if (X_URL) { a.href = X_URL; a.target = '_blank'; a.rel = 'noopener'; }
    else { a.removeAttribute('href'); a.classList.add('is-soon'); a.setAttribute('aria-disabled', 'true'); a.title = 'Coming soon'; }
  });
  $$('[data-x-soon]').forEach((e) => (e.hidden = !!X_URL));
}

/* ── copy CA ─────────────────────────────────────────────── */
function copyCA(btn) {
  if (!CONTRACT_ADDRESS) return;
  const done = () => {
    const label = $('.copy-label', btn);
    btn.classList.add('copied');
    if (label) label.textContent = 'Copied!';
    toast('Contract address copied');
    setTimeout(() => { btn.classList.remove('copied'); if (label) label.textContent = 'Copy'; }, 1800);
  };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(CONTRACT_ADDRESS).then(done, fallback);
  else fallback();
  function fallback() {
    const t = document.createElement('textarea');
    t.value = CONTRACT_ADDRESS; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); done(); } catch (e) {}
    t.remove();
  }
}
let toastTimer;
function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ── marquee ─────────────────────────────────────────────── */
function buildTape(el, items) {
  const html = items.map((t) => `<span class="tape-item">${t}</span><svg class="tape-dot" aria-hidden="true"><use href="#i-eth"/></svg>`).join('');
  el.innerHTML = `<div class="tape-track">${html}${html}${html}${html}</div>`;
}

/* ── live stats (real data from Dexscreener; "—" if unavailable) ── */
const fmtUsd = (n) => {
  if (n == null || isNaN(n)) return '—';
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
  return '$' + n.toFixed(0);
};
const STATS_REFRESH_MS = 30000;
let statsBusy = false;
function markUpdated() {
  const el = $('#stUpdated');
  if (!el) return;
  const t = new Date();
  el.textContent = 'Updated ' + t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
async function loadStats() {
  if (!CONTRACT_ADDRESS || statsBusy) return;
  statsBusy = true;
  try {
    const r = await fetch(STATS_API + '?t=' + Date.now(), { cache: 'no-store' });
    const pairs = await r.json();
    if (!Array.isArray(pairs) || !pairs.length) return;
    pairs.sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0));
    const p = pairs[0];
    $('#stMcap').textContent = fmtUsd(p.marketCap ?? p.fdv);
    $('#stLiq').textContent = fmtUsd(p.liquidity?.usd);
    $('#stVol').textContent = fmtUsd(p.volume?.h24);
    $$('[data-live]').forEach((e) => e.classList.add('live'));
    markUpdated();
  } catch (e) { /* keep the last good numbers */ }
  finally { statsBusy = false; }
}
function startStatsRefresh() {
  loadStats();
  setInterval(() => { if (!document.hidden) loadStats(); }, STATS_REFRESH_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadStats(); });
}

/* ── reveal on scroll ────────────────────────────────────── */
function reveal() {
  const els = $$('.reveal');
  if (reduce || !('IntersectionObserver' in window) || document.documentElement.classList.contains('static')) {
    els.forEach((e) => e.classList.add('in')); return;
  }
  const io = new IntersectionObserver((es) => es.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: 0.12 });
  els.forEach((e) => io.observe(e));
}

/* ── lightbox ────────────────────────────────────────────── */
function lightbox() {
  const lb = $('#lightbox'), img = $('img', lb), cap = $('.lb-cap', lb);
  $$('.g-item').forEach((a) => a.addEventListener('click', (ev) => {
    ev.preventDefault();
    img.src = a.dataset.full || a.getAttribute('href'); img.alt = a.dataset.cap || '';
    cap.textContent = a.dataset.cap || ''; lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false');
  }));
  const close = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); };
  lb.addEventListener('click', close);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}

/* ── mobile nav ──────────────────────────────────────────── */
function nav() {
  const b = $('#navBtn'), m = $('#navMenu');
  b.addEventListener('click', () => { const o = m.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
  $$('a', m).forEach((a) => a.addEventListener('click', () => { m.classList.remove('open'); b.setAttribute('aria-expanded', false); }));
}

document.addEventListener('DOMContentLoaded', () => {
  applyConfig();
  buildTape($('#tapeA'), TAPE_A); buildTape($('#tapeB'), TAPE_B);
  $$('[data-copy]').forEach((b) => b.addEventListener('click', () => copyCA(b)));
  $$('.is-soon').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
  $('#year').textContent = new Date().getFullYear();
  nav(); lightbox(); reveal(); startStatsRefresh();
});
