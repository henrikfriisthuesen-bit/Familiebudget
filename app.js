(() => {
'use strict';
/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const MON = ['Jan','Feb','Mar','Apr','Maj','Jun','Jul','Aug','Sep','Okt','Nov','Dec'];
const MONL = ['januar','februar','marts','april','maj','juni','juli','august','september','oktober','november','december'];
const nf = new Intl.NumberFormat('da-DK', {maximumFractionDigits: 0});
const fmt = v => nf.format(Math.round(v || 0));
const kr = v => fmt(v) + ' kr';
const kr0 = v => (v ? fmt(v) : '');
const pct = v => (v > 0 ? '+' : '') + (Math.round(v * 10) / 10).toString().replace('.', ',') + ' %';
const sum = a => a.reduce((s, v) => s + (+v || 0), 0);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
// Budgettet regnes kun i hele kroner – ingen ører nogen steder.
const whole = v => Math.round(+v || 0);
const parseKr = s => whole(parseNum(s));
const parseNum = s => { s = String(s ?? '').trim().replace(/\s|kr\.?/gi, ''); if (!s) return 0; if (/,/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); const n = parseFloat(s); return isFinite(n) ? Math.round(n * 100) / 100 : 0; };
const slug = s => String(s).toLowerCase().replace(/æ/g,'ae').replace(/ø/g,'oe').replace(/å/g,'aa').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60) || 'post';
const uid = () => Math.random().toString(36).slice(2, 9);
const store = { get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }, set(k,v){ try { localStorage.setItem(k,v); } catch(e){} } };
const TYPES = {income:'Indtægt', expense:'Udgift', insurance:'Forsikring', loan:'Lån', savings:'Opsparing'};
const INSURERS = [
  ['Tryg','https://tryg.dk'],['Alka','https://www.alka.dk'],['Codan','https://www.codan.dk'],['GF Forsikring','https://www.gf-forsikring.dk'],
  ['LB Forsikring','https://www.lb.dk'],['If / Topdanmark','https://www.if.dk'],['Købstædernes Forsikring','https://www.kfforsikring.dk'],['Runa Forsikring','https://www.runaforsikring.dk'],
  ['Privatsikring','https://www.privatsikring.dk'],['Popermo','https://www.popermo.dk'],['Alm. Brand','https://www.almbrand.dk'],['FDM Forsikring','https://www.fdm.dk'],['TJM Forsikring','https://tjm-forsikring.dk'],['Forsia','https://www.forsia.dk'],['Bauta Forsikring','https://www.bauta.dk'],['Vestjylland Forsikring','https://www.vestjylland.dk']
];
/* Anbefalet ud fra jeres behov (november 2026) */
const RECOMMENDED = [
  {n: 'Bauta Forsikring', u: 'https://www.bauta.dk', why: 'LB Forsikrings selskab for sygeplejersker og andre i sundhedssektoren. Medlemsejet med overskudsdeling.', who: 'Kan være relevant, hvis en af jer arbejder i sundhedssektoren (fx som DSR-medlem).'},
  {n: 'TJM Forsikring', u: 'https://tjm-forsikring.dk', why: 'Bedst i Test på samlede forsikringer 3 år i træk (Tænk, august 2025) – billigst uden samlerabat.', who: 'Kræver medlemskab af en af deres 64 samarbejdende fagforeninger – tjek om jeres fagforeninger er med.', check: 'https://tjm-forsikring.dk/faglige-organisationer'},
  {n: 'Alka', u: 'https://www.alka.dk', why: 'Bedst i Test på samlede forsikringer (Tænk, august 2025). Lave grundpriser og mulig bonus fra TryghedsGruppen.', who: 'Spørg om medlemsrabat via fagforening.'},
  {n: 'Popermo', u: 'https://www.popermo.dk', why: 'Bedst i Test på samlede forsikringer (Tænk, august 2025). Mindre, medlemsejet selskab.', who: 'Spørg om de forsikrer, hvor I bor.'},
  {n: 'Vestjylland Forsikring', u: 'https://www.vestjylland.dk', why: 'Danmarks mest tilfredse privatkunder 5 år i træk (EPSI, november 2026).', who: 'Spørg om de forsikrer, hvor I bor.'}
];
function recommendedHtml(){
  const qs = Object.values(S.quotes || {});
  return `<h4 style="margin:14px 0 8px;font-size:13px">Anbefalet at spørge først – ud fra jeres behov</h4>
    <div class="recs">${RECOMMENDED.map(r => { const got = qs.filter(q => norm(q.company).includes(norm(r.n.split(' ')[0])));
      return `<div class="idea" style="padding:10px 0;display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:240px"><b>${esc(r.n)}</b>${got.length ? ` <span class="badge good">✓ ${got.length} tilbud</span>` : ''}
        <div style="font-size:13.5px;color:var(--ink-2)">${esc(r.why)}</div><div class="muted" style="font-size:12.5px">${esc(r.who)}${r.check ? ` <a href="${r.check}" target="_blank" rel="noopener">Se listen</a>` : ''}</div></div>
        <span style="display:flex;gap:6px;flex-wrap:wrap"><a class="btn small" href="${r.u}" target="_blank" rel="noopener">Åbn ${esc(r.u.replace(/^https?:\/\/(www\.)?/, ''))}</a><button class="btn small" data-act="editQuote" data-co="${esc(r.n)}">Registrér tilbud</button></span></div>`; }).join('')}</div>
    <p class="muted" style="font-size:12.5px;margin:6px 0 0">Bed også om pris på bilforsikringen alene – elbilforsikring kan variere med op til 7.000 kr for samme bil (Tænk, januar 2026). Brug det bedste tilbud til at forhandle med jeres nuværende selskab.</p>`;
}

/* ---------- state ---------- */
const S = { f:{q:'', cat:'', kind:'', m:new Date().getMonth()}, qsel:null, years:{}, year:null, ins:{lines:{}}, hh:{}, quotes:{}, sv:{items:{}}, db:null, dbState:'loading', tab:'oversigt', ai:null, aiBusy:false, dl:null, sample:null, assets:null, docs:{lines:{}}, goals:{items:{}}, rules:{map:{}}, insrev:{}, review:{}, chg:{months:{}}, finds:{items:{}}, loans:{lines:{}}, pantry:null, grM:null, papers:{read:{}, propTax:{}}, wealth:{snaps:{}}, req:{}, loaded:{} };
const B = () => S.years[S.year];

/* ---------- calc ---------- */
function catMonth(c, m){ return c.lines.reduce((s, l) => s + (+l.amounts[m] || 0), 0); }
function calc(b){
  const inc = Array(12).fill(0), exp = Array(12).fill(0), byCat = {};
  for (const c of b.categories){
    const arr = Array.from({length:12}, (_, m) => catMonth(c, m));
    byCat[c.id] = arr;
    arr.forEach((v, m) => (c.type === 'income' ? inc : exp)[m] += v);
  }
  const start = [], end = [];
  let bal = startOf(b);
  for (let m = 0; m < 12; m++){ start[m] = bal; bal += inc[m] - exp[m]; end[m] = bal; }
  const incT = sum(inc), expT = sum(exp);
  let minM = 0; end.forEach((v, m) => { if (v < end[minM]) minM = m; });
  return {inc, exp, start, end, byCat, incT, expT, res: incT - expT, endBal: bal, minM, min: end[minM]};
}
const FIXED_DEFAULT = ['Renter', 'Regulering'];
const resetsYearly = c => c.yearReset != null ? !!c.yearReset : /diverse/i.test(c.name || '');
const isFixedPost = l => l.keepInReset != null ? !!l.keepInReset : /^(renter|regulering)$/i.test(String(l.name || '').trim());
function fixedOptions(cat){ const names = cat.lines.filter(isFixedPost).map(l => l.name); if (/diverse/i.test(cat.name)) FIXED_DEFAULT.forEach(n => { if (!names.some(x => norm(x) === norm(n))) names.push(n); }); return names; }
function startOf(b){ const p = S.years && S.years[String(+b.year - 1)]; if (b.startAuto && p && p !== b) return Math.round(calc(p).endBal); return +b.startBalance || 0; }
function mode(arr){ const c = new Map(); let best = arr[0], bc = 0; for (const v of arr){ const n = (c.get(v) || 0) + 1; c.set(v, n); if (n > bc){ bc = n; best = v; } } return best; }
function info(l){
  const a = l.amounts.map(v => +v || 0), nz = a.filter(v => v !== 0);
  const distinct = [...new Set(nz)];
  const base = nz.length ? mode(nz.slice(0, Math.ceil(nz.length / 2))) : 0;
  return {a, nz, distinct, base, last: nz[nz.length - 1] || 0, total: sum(a)};
}
function allLines(b, pred){ const out = []; for (const c of b.categories) for (const l of c.lines) if (!pred || pred(l, c)) out.push({l, c}); return out; }
function prevBudget(){ return S.years[String(+S.year - 1)]; }
const isRec = (b, m) => !!(b.rec && b.rec[m]);
const recCount = b => (b.rec || []).filter(Boolean).length;
function incTransfers(b){ const inc = b.categories.find(c => c.type === 'income'); return inc ? inc.lines.filter(l => /^overf(ø|oe)rt fra/i.test(l.name) && sum(l.amounts) > 0) : []; }
function nextOpenMonth(b){
  let last = -1; for (let m = 0; m < 12; m++) if (isRec(b, m)) last = m;
  if (last >= 0) return last + 1;
  const now = new Date(), y = now.getFullYear();
  return +b.year === y ? now.getMonth() : (+b.year < y ? 12 : 0);
}
const DEFICIT_LIMIT = 1000;
// Afstemt-status ud fra de markerede måneder (datoen alene kan være forældet, når en måned er genåbnet)
function recLabel(b){ const r = b.rec || []; let last = -1; for (let i = 0; i < 12; i++) if (r[i]) last = i; return last < 0 ? '' : `til og med ${MONL[last]}${b.reconciled ? ` (${b.reconciled})` : ''}`; }
function deficitAdvice(b, fromOverride){
  // målet er, at årets resultat går i 0 (±1.000 kr), så startsaldoen bliver stående som buffer og næste år ikke får et efterslæb
  const c = calc(b); if (c.res >= -DEFICIT_LIMIT) return null;
  const tl = incTransfers(b), persons = Math.max(1, tl.length);
  const from = fromOverride ?? nextOpenMonth(b), months = Math.max(0, 12 - from);
  const per = months ? Math.ceil(-c.res / months / persons / 50) * 50 : 0;
  return {def: -c.res, persons, from, months, per, total: per * persons, tl};
}
function adviceHtml(b){
  const a = deficitAdvice(b); if (!a) return '';
  return `<div class="st-adv">${a.months ? `<span>Sæt <b>${kr(a.per)} mere ind pr. person</b> om måneden fra ${MONL[a.from]}, så går året i 0.</span>${a.tl.length ? '<button class="btn small primary" data-act="applyRaise">Læg ind i budgettet</button>' : ''}` : '<span>Året er afsluttet – tag højde for underskuddet i næste års budget.</span>'}</div>`;
}
function raiseModal(){
  const b = B(), a = deficitAdvice(b); if (!a) return;
  openModal(`<h2>Forhøj månedlig overførsel</h2><p class="muted" style="margin:0 0 12px">Årets resultat bliver ${kr(-a.def)}. Målet er 0, så startsaldoen bliver stående som buffer, og næste år ikke starter med et efterslæb. Beløbet lægges oven i overførslerne fra den valgte måned.</p>
    <div class="row2"><label class="field">Forhøjelse pr. person pr. måned (kr)<input class="inp num" id="rsPer" inputmode="decimal" value="${fmt(a.per)}"></label>
    <label class="field">Fra måned<select class="inp" id="rsFrom">${MONL.map((m, i) => `<option value="${i}" ${i === a.from ? 'selected' : ''} ${isRec(b, i) ? 'disabled' : ''}>${m}${isRec(b, i) ? ' (afstemt)' : ''}</option>`).join('')}</select></label></div>
    <div style="margin-top:10px">${a.tl.map(l => `<label class="chk"><input type="checkbox" data-rsl="${l.id}" checked><span>${esc(l.name)}</span></label>`).join('')}</div>
    <p id="rsPrev" class="muted" style="margin:10px 0 0"></p>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="rsGo">Opdatér budget</button></div>`, sheet => {
    const get = () => ({per: parseNum($('#rsPer').value), from: +$('#rsFrom').value, ids: $$('[data-rsl]', sheet).filter(i => i.checked).map(i => i.dataset.rsl)});
    const prev = () => { const g = get(); const add = g.per * g.ids.length * (12 - g.from); const cc = calc(b), res = cc.res + add; $('#rsPrev').innerHTML = `Ekstra indtægt i år: <b>${kr(add)}</b> · nyt resultat: <b class="${res < -DEFICIT_LIMIT ? 'st-crit' : 'st-good'}">${res >= 0 ? '+' : ''}${kr(res)}</b> · saldo ultimo december ${kr(cc.endBal + add)}`; };
    sheet.addEventListener('input', prev); sheet.addEventListener('change', prev); prev();
    MODAL_ACTS = { rsGo(){ const g = get(); if (!g.per || !g.ids.length) return;
      b.categories.forEach(c => c.lines.forEach(l => { if (g.ids.includes(l.id)) for (let m = g.from; m < 12; m++) l.amounts[m] = (+l.amounts[m] || 0) + g.per; }));
      saveYear(); closeModal(); render(); toast('Overførslerne er forhøjet ✓'); } };
  });
}

/* ---------- db ---------- */
const pending = {};
function setSync(t, err){ const el = $('#sync'); el.textContent = t; el.classList.toggle('err', !!err); }
function queueSave(path, getData, delay = 700){
  if (!S.db){ setSync('Ikke gemt (offline)', true); return; }
  const p = pending[path] || (pending[path] = {timer:null, writing:false, dirty:false});
  p.getData = getData; p.dirty = true; clearTimeout(p.timer);
  p.timer = setTimeout(() => flush(path), delay);
  setSync('Gemmer…');
}
async function flush(path){
  const p = pending[path]; if (!p) return;
  if (p.writing){ p.again = true; return; }
  p.writing = true; p.dirty = false;
  try { await S.db.doc(path).set(clone(p.getData())); setSync('Gemt ✓'); }
  catch (e){
    if (e && e.code === 'unavailable'){ await new Promise(r => setTimeout(r, 800 + Math.random() * 800)); try { await S.db.doc(path).set(clone(p.getData())); setSync('Gemt ✓'); } catch(e2){ setSync('Kunne ikke gemme', true); } }
    else if (e && e.code === 'quota_exceeded'){ setSync('Lager fyldt', true); toast('Databasen er fuld – slet gamle tilbud eller år.'); }
    else setSync('Kunne ikke gemme', true);
  }
  p.writing = false;
  if (p.again || p.dirty){ p.again = false; flush(path); }
}
const isDirty = path => { const p = pending[path]; return !!(p && (p.dirty || p.writing)); };
function wholeBudget(b){ if (!b || !b.categories) return b; const r = a => Array.isArray(a) ? a.map(v => v == null || v === '' ? v : whole(v)) : a;
  if (b.startBalance != null) b.startBalance = whole(b.startBalance);
  if (b.bank) Object.keys(b.bank).forEach(k => { if (b.bank[k] != null) b.bank[k] = whole(b.bank[k]); });
  b.categories.forEach(c => c.lines.forEach(l => { l.amounts = r(l.amounts); if (l.plan) l.plan = r(l.plan); if (l.auto) l.auto = r(l.auto); if (l.endBackup) l.endBackup = r(l.endBackup); })); return b; }
const saveYear = (y = S.year) => { wholeBudget(S.years[y]); queueSave('budgets/' + y, () => S.years[y]); scheduleSync(String(+y + 1)); };
const saveIns = () => queueSave('insurance/meta', () => S.ins);
const saveHH = () => queueSave('settings/household', () => S.hh, 1000);
const saveSv = () => queueSave('savings/status', () => S.sv, 900);
const saveDocs = () => queueSave('docs/index', () => S.docs, 300);
const saveGoals = () => queueSave('settings/goals', () => S.goals, 600);
const saveRules = () => queueSave('settings/bankrules', () => S.rules, 600);
const saveInsrev = () => queueSave('settings/insreview', () => S.insrev, 300);
const saveReview = () => queueSave('insurance/review', () => S.review, 300);
const saveChg = () => queueSave('settings/charging', () => S.chg, 400);
const saveFinds = () => queueSave('settings/pricefinds', () => S.finds, 400);
const saveLoans = () => queueSave('settings/loans', () => S.loans, 400);
const saveWealth = () => queueSave('settings/wealth', () => S.wealth, 400);
const saveReq = () => queueSave('settings/requests', () => S.req, 200);
async function delYearDoc(y){ if (!S.db) return; try { await S.db.collection('budgets').doc(String(y)).delete(); } catch (e){} }
async function saveQuote(q){ if (!S.db) return; setSync('Gemmer…'); try { await S.db.collection('quotes').doc(q.id).set(clone(q)); setSync('Gemt ✓'); } catch(e){ setSync('Kunne ikke gemme', true); } }
async function delQuote(id){ if (!S.db) return; try { await S.db.collection('quotes').doc(id).delete(); } catch(e){} }

let renderTimer = null;
function softRender(){ clearTimeout(renderTimer); renderTimer = setTimeout(() => { const a = document.activeElement; if (a && $('#view').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) { softRender(); return; } if (!$('#modal').classList.contains('hidden')) { softRender(); return; } render(); }, 250); }

async function initDb(){
  const use = n => Promise.resolve().then(() => window.claude?.use?.(n)).catch(() => null);
  let [db, dl, smp, ast] = await Promise.all([use('db'), use('downloads'), use('sample'), use('assets')]);
  S.dl = dl || null; S.sample = smp || null; S.assets = ast || null;
  if (!db){ S.dbState = 'none'; setSync('Ikke forbundet', true); render(); return; }
  S.db = db; let got = false;
  const timer = setTimeout(() => { if (!got){ S.dbState = 'slow'; render(); } }, 10000);
  const onErr = e => { clearTimeout(timer); S.dbState = 'error'; setSync('Forbindelse mistet', true); render(); };
  db.collection('budgets').onSnapshot(snap => {
    let changed = false;
    for (const ch of snap.docChanges()){
      const id = ch.doc.id, path = 'budgets/' + id;
      if (isDirty(path)) continue;
      if (ch.type === 'removed'){ delete S.years[id]; changed = true; continue; }
      const d = ch.doc.data();
      if (JSON.stringify(d) !== JSON.stringify(S.years[id])){ S.years[id] = clone(d); changed = true; }
    }
    if (!snap.metadata.fromCache){ got = true; clearTimeout(timer); }
    if (S.dbState !== 'ok' && !snap.metadata.fromCache){ S.dbState = 'ok'; changed = true; }
    if (!S.year || !S.years[S.year]) { pickYear(); changed = true; }
    if (changed) softRender();
  }, onErr);
  const sub = (path, key, def) => db.doc(path).onSnapshot(s => {
    if (isDirty(path)) return;
    const d = s.exists ? s.data() : def; S.loaded[key] = true;
    if (JSON.stringify(d) !== JSON.stringify(S[key])){ S[key] = clone(d); softRender(); }
  }, () => {});
  sub('insurance/meta', 'ins', {lines:{}});
  sub('settings/household', 'hh', {});
  sub('savings/status', 'sv', {items:{}});
  sub('docs/index', 'docs', {lines:{}});
  sub('settings/goals', 'goals', {items:{}});
  sub('settings/bankrules', 'rules', {map:{}});
  sub('settings/insreview', 'insrev', {});
  sub('insurance/review', 'review', {});
  sub('settings/charging', 'chg', {months:{}});
  sub('settings/pricefinds', 'finds', {items:{}});
  sub('settings/loans', 'loans', {lines:{}});
  sub('settings/papers', 'papers', {read:{}, propTax:{}}); // skrives af Claudes dokumentlæsning
  sub('settings/wealth', 'wealth', {snaps:{}});
  sub('settings/requests', 'req', {});
  sub('settings/telecom', 'tel', {lines:{}}); // mobil og streaming: abonnementer, behov og markedspriser
  sub('settings/tips', 'tips', {items:{}}); // forslag skrevet af Claudes opgaver (fx mobil og streaming) // bestillinger til Claude (læs dokumenter)
  sub('spisekammeret/forbrug', 'pantry', null); // skrives af Spisekammeret – kun til visning, aldrig i beregninger
  db.collection('quotes').onSnapshot(snap => {
    const q = {}; snap.docs.forEach(d => q[d.id] = d.data());
    if (JSON.stringify(q) !== JSON.stringify(S.quotes)){ S.quotes = q; softRender(); }
  }, () => {});
}
function pickYear(){
  const ys = Object.keys(S.years).sort();
  const saved = store.get('budget.year');
  const cur = String(new Date().getFullYear());
  S.year = (saved && S.years[saved]) ? saved : (S.years[cur] ? cur : ys[ys.length - 1] || null);
}

/* ---------- shell ---------- */
const ICONS = {
  oversigt:'<path d="M4 13h6V4H4zM14 20h6V11h-6zM4 20h6v-4H4zM14 4v4h6V4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  budget:'<path d="M4 5h16M4 10h16M4 15h16M4 20h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/>',
  besparelser:'<path d="M12 3v18M16.5 7.5c-.8-1.3-2.5-2-4.5-2-2.5 0-4.5 1.3-4.5 3.2 0 4.3 9 2.3 9 6.6 0 1.9-2 3.2-4.5 3.2-2.1 0-3.9-.8-4.7-2.2" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  forsikringer:'<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  afstem:'<path d="M9 5h10M9 12h10M9 19h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M3.5 5l1.5 1.5L7.5 4M3.5 12l1.5 1.5 2.5-2.5M3.5 19l1.5 1.5 2.5-2.5" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  dagligvarer:'<rect x="6.5" y="3" width="11" height="3.2" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7.5 6.2C6 7.4 5 8.9 5 10.8v7.7A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5v-7.7c0-1.9-1-3.4-2.5-4.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><rect x="8.5" y="11.5" width="7" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  el:'<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  familie:'<circle cx="9" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 20c.4-3.6 2.6-5.6 5.5-5.6s5.1 2 5.5 5.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="16.8" cy="9.6" r="2.4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M15.6 14.6c2.6-.3 4.6 1.4 4.9 4.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  more:'<path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/>',
  ideer:'<path d="M6 3h9l3 3v15H6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 16l6-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="9.5" cy="10.5" r="1.1" fill="currentColor"/><circle cx="14.5" cy="15.5" r="1.1" fill="currentColor"/>'
};
const TABS = [['oversigt','Oversigt','Oversigt'],['budget','Budget','Budget'],['afstem','Afstem','Afstem'],['besparelser','Besparelser','Spar'],['familie','Familie','Familie'],['el','El og opladning','El'],['dagligvarer','Dagligvarer','Mad'],['forsikringer','Forsikringer','Forsikring'],['ideer','Skat og idéer','Skat']];
/* på mobil vises de fire første faner i bunden; resten ligger under "Mere" */
const TAB_MAIN = ['oversigt', 'budget', 'afstem', 'besparelser'];
/* kort der er flyttet til en anden fane – gamle links (fx fra huskelisten) virker stadig */
const CARD_TAB = {carCard: 'familie', ks: 'familie', kidSaveCard: 'familie', efsCard: 'familie', childCard: 'familie', goalsCard: 'familie', loanCard: 'besparelser', telCard: 'besparelser', bankCard: 'besparelser', wealthCard: 'besparelser'};
function tabCounts(){
  const c = {}, f = (k, fn) => { try { const n = fn(); if (n > 0) c[k] = n; } catch (e){} };
  const b = remBudget(); if (!b) return c;
  f('oversigt', () => remSplit(b, !!yearEndCard()).hi.length);
  f('afstem', () => { const now = new Date(); if (+b.year !== now.getFullYear()) return 0; let n = 0; for (let m = 0; m < now.getMonth(); m++) if (!isRec(b, m)) n++; return n; });
  f('budget', () => openFinds().length);
  f('el', () => chgMissing() ? 1 : 0);
  f('forsikringer', () => { const L = insLines(b), rs = reviewState(); let n = L.filter(({l}) => monthlyIssue(l)).length; try { n += coverRows(b).filter(x => x.dbl).length; } catch (e){} return n; });
  f('ideer', () => taxReminders().length);
  f('besparelser', () => loanState().act ? 1 : 0);
  return c;
}
function renderShell(){
  const tc = S.years && Object.keys(S.years).length ? tabCounts() : {};
  const tb = ([id, n, sh]) => `<button data-tab="${id}" class="${TAB_MAIN.includes(id) ? '' : 'sec'}" ${S.tab === id ? 'aria-current="page"' : ''} ${tc[id] ? `aria-label="${n} – ${tc[id]} at gøre"` : ''}><span class="tico"><svg viewBox="0 0 24 24">${ICONS[id]}</svg>${tc[id] ? `<b class="tbn">${tc[id]}</b>` : ''}</span><span class="tl-l">${n}</span><span class="tl-s">${sh}</span></button>`;
  const secN = TABS.filter(t => !TAB_MAIN.includes(t[0])).reduce((a, t) => a + (tc[t[0]] || 0), 0), secOn = !TAB_MAIN.includes(S.tab);
  $('#tabs').innerHTML = TABS.map(tb).join('') + `<button class="more" data-act="moreTabs" ${secOn ? 'aria-current="page"' : ''} aria-label="Mere: El, Mad, Forsikring, Skat og Familie${secN ? ' – ' + secN + ' at gøre' : ''}"><span class="tico"><svg viewBox="0 0 24 24">${ICONS.more}</svg>${secN ? `<b class="tbn">${secN}</b>` : ''}</span><span class="tl-s">${secOn ? esc(TABS.find(t => t[0] === S.tab)[2]) : 'Mere'}</span></button>`;
  const ys = Object.keys(S.years).sort();
  $('#yearSel').innerHTML = ys.map(y => `<option value="${y}" ${y === S.year ? 'selected' : ''}>${y}${S.years[y] && S.years[y].draft ? ' (udkast)' : ''}</option>`).join('') || '<option>–</option>';
  $('#hh').textContent = B()?.title || '';
}
/* hash = "#fane" eller "#fane/element-id" (hop til et kort, fx fra huskelisten) */
document.addEventListener('toggle', e => { const d = e.target; if (!d.open || !d.matches || !d.matches('details.menu')) return; const p = d.querySelector('.menu-pop, .menu-b'); if (!p) return;
  // hold menuen inden for skærmen (screen.width bruges, fordi mobilbrowsere kan gøre innerWidth bredere end skærmen)
  p.style.left = ''; p.style.right = ''; p.style.maxWidth = ''; const vw = Math.min(innerWidth, document.documentElement.clientWidth, screen.width || innerWidth), dr = d.getBoundingClientRect();
  p.style.maxWidth = (vw - 16) + 'px'; const r = p.getBoundingClientRect(); let left = r.left;
  if (r.right > vw - 8) left -= r.right - (vw - 8); if (left < 8) left = 8;
  if (left !== r.left){ p.style.right = 'auto'; p.style.left = (left - dr.left) + 'px'; } }, true);
function routeFromHash(){ const [h, a] = location.hash.slice(1).split('/'); if (TABS.some(t => t[0] === h)) S.tab = h; const id = a ? decodeURIComponent(a) : ''; const ct = id && (CARD_TAB[id] || CARD_TAB[id.split('-')[0]]); if (ct) S.tab = ct; return id; }
/* gør et element synligt: åbn foldede afsnit, sammenfoldede kort og det rigtige faneblad */
function revealEl(el){
  let p = el.closest('[data-segp]'); while (p){ segShow(p.dataset.segp); p = p.parentElement && p.parentElement.closest('[data-segp]'); }
  let d = el.closest('details'); while (d){ d.open = true; d = d.parentElement && d.parentElement.closest('details'); }
  const card = el.closest('.card.collapsed'); if (card){ const t = card.querySelector(':scope > h2 > .ctog'); if (t) t.click(); else card.classList.remove('collapsed'); }
}
function goCard(tab, id){ S.tab = CARD_TAB[id] || tab; history.replaceState(null, '', '#' + S.tab); render(); jumpTo(id); }
function jumpTo(id, tries){
  if (!id){ window.scrollTo(0, 0); return; }
  tries = tries || 0;
  if (!tries) try { history.replaceState(null, '', '#' + S.tab); } catch (e){}
  /* data kan stadig være ved at blive hentet – prøv igen et øjeblik */
  setTimeout(() => { const el = document.getElementById(id); if (!el){ if (tries < 25) jumpTo(id, tries + 1); else window.scrollTo(0, 0); return; }
    revealEl(el);
    el.scrollIntoView({block: 'start'}); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 2200); }, tries ? 150 : 60);
}
window.addEventListener('fbkey', () => { const y = scrollY; render(); scrollTo(0, y); });
window.addEventListener('hashchange', () => { const a = routeFromHash(); render(); jumpTo(a); });

function render(){
  try { if (S.dbState === 'ok' || window.STANDALONE) setTimeout(migrateKnown, 50); } catch (e){}
  if (!TABS.some(t => t[0] === S.tab)) S.tab = 'oversigt';
  renderShell();
  const v = $('#view');
  hideTip();
  if (!B()){
    if (S.dbState === 'loading'){ v.innerHTML = '<div class="empty"><div class="big">⏳</div><p>Henter budget…</p></div>'; return; }
    v.innerHTML = `<div class="empty card"><div class="big">📊</div><h1>Intet budget endnu</h1>
      <p class="sub keep">${S.dbState === 'none' ? 'Data kan ikke gemmes i denne visning – åbn appen på claude.ai for at gemme. ' : S.dbState === 'slow' ? 'Kan ikke nå databasen endnu – tjek forbindelsen. ' : ''}Importér jeres budget fra Excel for at komme i gang.</p>
      <div class="inline" style="justify-content:center"><button class="btn primary" data-act="import">Importér Excel-budget</button><button class="btn" data-act="restore">Gendan fra sikkerhedskopi</button>${window.STANDALONE ? '<button class="btn" data-act="syncSetup">☁︎ Hent fra GitHub (synk)</button>' : ''}</div></div>`;
    return;
  }
  const banner = S.dbState === 'none' ? '<div class="banner err">Denne visning kan ikke gemme ændringer. Åbn appen på claude.ai for at gemme.</div>'
    : S.dbState === 'slow' ? '<div class="banner err">Kan ikke nå databasen lige nu – tallene kan være forældede.</div>'
    : S.dbState === 'error' ? '<div class="banner err">Forbindelsen til databasen blev afbrudt. Genindlæs siden.</div>' : '';
  const views = {oversigt:vOverview, budget:vBudget, afstem:vReconcile, besparelser:vSavings, familie:vFamily, el:vEl, dagligvarer:vGroceries, forsikringer:vInsurance, ideer:vIdeas};
  v.innerHTML = banner + views[S.tab]();
  afterRender();
}
/* faneblade inde i en fane (fx Spar: Forslag / Lån og bank / Formue) – alle paneler ligger i siden, kun ét vises */
function segGet(k, opts){ const v = store.get('seg.' + k); return opts.some(o => o[0] === v) ? v : opts[0][0]; }
function segBar(k, opts, label){ const cur = segGet(k, opts); return `<div class="seg" role="tablist" aria-label="${esc(label || '')}">${opts.map(([v, n, c]) => `<button type="button" role="tab" data-act="seg" data-k="${k}" data-v="${v}" aria-selected="${v === cur}">${n}${c ? ` <b class="sgn">${c}</b>` : ''}</button>`).join('')}</div>`; }
const isMob = () => innerWidth < 900;
/* detaljer, der er foldet sammen på mobil (og altid åbne på computer). Valget huskes pr. enhed */
const mFold = (key, t, html, open) => html ? `<details class="fold mfold" data-mf="${key}" ${!isMob() || open || store.get('mf.' + key) === '1' ? 'open' : ''}><summary>${t}</summary>${html}</details>` : '';
document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.mf; if (k && isMob()) store.set('mf.' + k, e.target.open ? '1' : '0'); }, true);
function segPanel(k, opts, v, html){ return `<div data-segp="${k}:${v}" role="tabpanel" ${segGet(k, opts) === v ? '' : 'hidden'}>${html}</div>`; }
function segShow(kv){ const [k, v] = kv.split(':'); store.set('seg.' + k, v);
  $$(`[data-segp^="${k}:"]`).forEach(p => { p.hidden = p.dataset.segp !== kv; });
  $$(`.seg [data-k="${k}"]`).forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === v)));
  if (S.tab === 'oversigt') drawCharts(); }
function collapsedSet(){ try { return new Set(JSON.parse(store.get('budget.collapsed') || '[]')); } catch (e){ return new Set(); } }
function openedSet(){ try { return new Set(JSON.parse(store.get('budget.opened') || '[]')); } catch (e){ return new Set(); } }
function addCardToggles(){
  const set = collapsedSet(), opened = openedSet();
  $$('#view .card').forEach(c => { const h = c.querySelector(':scope > h2'); if (!h || c.querySelector(':scope > .ctog')) return;
    const key = (h.childNodes[0] && h.childNodes[0].textContent || h.textContent).trim().split(/\s+/).slice(0, 3).join(' ');
    if (/^Huskeliste|^Næste/.test(key)) return;
    const b = document.createElement('button'); b.className = 'ctog'; b.type = 'button'; b.dataset.cardkey = key;
    const upd = () => { const on = c.classList.contains('collapsed'); b.innerHTML = on ? '<span class="hide-m">▸ Vis</span><span class="only-m">›</span>' : '▾'; b.title = on ? 'Vis kortet' : 'Fold kortet sammen'; b.setAttribute('aria-expanded', String(!on)); };
    const dflt = c.dataset.done === '1' || !!c.closest('.olist');
    if (set.has(key) || (dflt && !opened.has(key))) c.classList.add('collapsed'); upd();
    h.addEventListener('click', ev => { if (c.classList.contains('collapsed') && !ev.target.closest('a,button,input,select,label')) b.click(); });
    b.addEventListener('click', ev => { ev.stopPropagation(); c.classList.toggle('collapsed'); const on = c.classList.contains('collapsed'), s2 = collapsedSet(), o2 = openedSet();
      if (on){ s2.add(key); o2.delete(key); } else { s2.delete(key); if (dflt) o2.add(key); }
      store.set('budget.collapsed', JSON.stringify([...s2])); store.set('budget.opened', JSON.stringify([...o2])); upd(); if (!on) drawCharts(); });
    h.prepend(b); });
}
function afterRender(){
  if (S.tab === 'oversigt'){ drawCharts(); addCardToggles(); }
  const cr = $('.chips.mrow'), con = cr && cr.querySelector('.on'); if (con) cr.scrollLeft = con.offsetLeft - cr.clientWidth / 2 + con.offsetWidth / 2;
  if (window.FBReminders && B()){ try { { const sp = remSplit(remBudget(), false); window.FBReminders(sp.hi.concat(sp.lo).map(x => x[1])); } } catch (e){} }
}
let lastW = innerWidth, lastMobile = innerWidth < 900;
window.addEventListener('resize', () => { clearTimeout(window.__rz); window.__rz = setTimeout(() => {
  const m = innerWidth < 900;
  if (S.tab === 'oversigt' && Math.abs(innerWidth - lastW) > 30) drawCharts();
  if (m !== lastMobile && B()){ const a = document.activeElement; if (!(a && /INPUT/.test(a.tagName))) render(); }
  lastW = innerWidth; lastMobile = m;
}, 200); });

/* ---------- OVERVIEW ---------- */
function vOverview(){
  const b = B(), c = calc(b);
  let h = `<div class="ovhead"><h1>Oversigt ${esc(S.year)}</h1><details class="menu"><summary aria-label="Flere handlinger">⋯</summary><div class="menu-b"><button class="btn small" data-act="yearReport" data-y="${esc(S.year)}">📋 Årsopgørelse</button><button class="btn small" data-act="goPapers">📎 Upload dokument</button>${S.dl ? '<button class="btn small" data-act="export">⬇ Download Excel</button>' : ''}</div></details></div><p class="sub">${esc(b.title || '')}${recLabel(b) ? ' · afstemt ' + esc(recLabel(b)) : ' · ikke afstemt endnu'}</p>`;
  h += draftBanner(b) + statusCard(b, c);
  const todo = todoCard(), soon = soonCard();
  h += todo && soon ? `<div class="grid2 ovtop">${todo}${soon}</div>` : todo + soon;
  h += `<h3 class="ogh">Tal og udvikling</h3><div class="olist">${mfmCard(b, c)}${chartsCard(b, c)}${compareCard(b)}${outCard()}</div><h3 class="ogh">Praktisk</h3><div class="olist">${transfersCard(b)}${bufferCard(b, c)}${endingCard(b)}${papersCard()}${wheelCard()}</div>`;
  return h;
}
/* status: årets resultat, saldo måned for måned og de vigtigste nøgletal */
function statusCard(b, c){
  const y = +S.year, cy = new Date().getFullYear(), rc = recCount(b), devRes = recDevResult(b), cr = creditAmt();
  const needM = c.expT / 12, avgInc = c.incT / 12, pc = c.expT ? Math.round(c.res / c.expT * 1000) / 10 : 0;
  const pos = Math.max(0, ...c.end), neg = Math.max(0, ...c.end.map(v => -v)), tot = pos + neg || 1, H = 64;
  const bars = c.end.map((v, m) => `<div class="sb" data-tip="${esc(MONL[m][0].toUpperCase() + MONL[m].slice(1))}: ${kr(v)}"><div class="up" style="height:${(H * pos / tot).toFixed(1)}px">${v > 0 ? `<i style="height:${Math.max(1.5, H * v / tot).toFixed(1)}px"></i>` : ''}</div><div class="dn" style="height:${(H * neg / tot).toFixed(1)}px">${v < 0 ? `<i style="height:${Math.max(1.5, -H * v / tot).toFixed(1)}px"></i>` : ''}</div><span>${MON[m][0]}</span></div>`).join('');
  const negN = c.end.filter(v => v < 0).length, low = c.min < floorAmt() || (!cr && c.min < 0);
  const ms = (l, v, d, cls) => `<div class="ms"><div class="l">${l}</div><div class="v num ${cls || ''}">${v}</div><div class="d">${d}</div></div>`;
  return `<div class="card status" id="statusCard"><div class="st-top"><div class="st-res">
      <div class="l">${y < cy ? 'Årets resultat blev' : 'Årets resultat'} <span style="font-weight:400">(mål 0 kr ± ${fmt(DEFICIT_LIMIT)})</span></div>
      <div class="big num ${c.res < -DEFICIT_LIMIT ? 'st-crit' : 'st-good'}">${c.res >= 0 ? '+' : ''}${kr(c.res)}</div>
      <div class="d hide-m">Indtægter ${kr(c.incT)} · udgifter ${kr(c.expT)} · saldo ultimo december ${kr(c.endBal)} (startsaldo ${kr(c.start[0])})</div></div>
      ${rc ? `<a class="badge ${rc === 12 ? 'good' : 'acc'} stb" href="#afstem" data-tip="Afvigelse ift. budget ${devRes >= 0 ? '+' : ''}${kr(devRes)}">Afstemt ${rc}/12</a>` : `<a class="badge stb" href="#afstem">Ikke afstemt</a>`}</div>
    ${adviceHtml(b)}
    <div class="st-body"><div class="st-chart"><div class="sbars" role="img" aria-label="Saldo ultimo hver måned: laveste ${kr(c.min)} i ${MONL[c.minM]}${negN ? ', ' + negN + ' måned' + (negN > 1 ? 'er' : '') + ' i minus' : ''}">${bars}</div><div class="cap"><span class="hide-m">Saldo på budgetkontoen ved hver måneds udgang</span><span class="only-m">Saldo ved månedens udgang · lavest <b class="${low ? 'st-crit' : c.min < 0 ? 'st-warn' : ''}">${kr(c.min)}</b> i ${MONL[c.minM]}</span></div></div>
    ${mFold('stms', 'Flere tal', `<div class="st-ms">
      ${ms('Laveste saldo', kr(c.min), MONL[c.minM], low ? 'st-crit' : c.min < 0 ? 'st-warn' : '')}
      ${cr ? ms('Fri på kassekreditten', kr(cr + Math.min(0, c.min)), 'når saldoen er lavest · af ' + kr(cr)) : ms('Måneder i minus', String(negN), negN ? 'se Buffer' : 'ingen', negN ? 'st-crit' : '')}
      ${ms('Ultimo december', kr(c.endBal), 'startsaldo ' + kr(c.start[0]) + ' · overføres til ' + (y + 1), c.endBal < 0 ? 'st-crit' : '')}
      ${(() => { // faste overførsler fra lønkonti mod det, der skal til for at saldoen ultimo december ender på 0 (startsaldoen regnes med)
        const tl = incTransfers(b), trY = tl.reduce((t, l) => t + sum(l.amounts), 0); if (!tl.length) return ms('Udgifter pr. md', kr(needM), 'gennemsnit · indtægter ' + kr(avgInc));
        const trM = trY / 12, needTr = (trY - c.res) / 12, diff = trM - needTr;
        return ms('Overførsel pr. md', kr(trM), `${tl.length > 1 ? 'I alt fra ' + tl.map(l => esc(l.name.replace(/^overf(ø|oe)rt fra\s*/i, ''))).join(' og ') : esc(tl[0].name)} · behov for resultat 0: ${kr(needTr)} · ${diff >= 0 ? kr(diff) + '/md i overskud' : kr(-diff) + '/md for lidt'}`, c.res < -DEFICIT_LIMIT ? 'st-crit' : ''); })()}
      <div class="ms only-m"><div class="l">Indtægter og udgifter</div><div class="d">${kr(c.incT)} ind · ${kr(c.expT)} ud i ${esc(S.year)}</div></div>
    </div>`)}</div></div>`;
}
/* huskeliste + årsskifte i ét kort; klarede punkter foldes væk */
function yeRow(i, st){ return `<div class="idea" style="padding:7px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap">${i.man ? `<input type="checkbox" data-act="yeCheck" data-y="${st.y}" data-k="${i.k}" ${i.done ? 'checked' : ''} aria-label="${esc(i.t)}" style="width:18px;height:18px">` : `<span aria-hidden="true" style="width:18px;text-align:center">${i.done ? '✅' : '◌'}</span>`}<span style="flex:1;min-width:180px;${i.done ? 'color:var(--ink-3);text-decoration:line-through' : ''}">${esc(i.t)}</span>${i.done ? '' : i.act}</div>`; }
function todoCard(){
  const rb = remBudget() || B(), st = yearEndState(), yeOn = !!(st && (S.year === String(st.y) || S.year === String(st.y + 1)));
  const {hi, lo, opt, hidden} = remSplit(rb, yeOn), items = hi.concat(lo);
  const dup = i => i.k === 'draft' && items.some(x => x[2] === 'year2' && String(x[3]) === String(st.y + 1)); // står allerede i huskelisten
  const yeOpen = yeOn ? st.items.filter(i => !i.done && !dup(i)) : [], yeDone = yeOn ? st.items.filter(i => i.done) : [];
  if (!items.length && !opt.length && !hidden.length && !yeOn) return '';
  const n = hi.length + yeOpen.length, show = Math.max(4, hi.length), more = items.length - show;
  const ye = yeOn ? `<div id="yeCard" class="ye-sec"><h3>Årsskifte ${st.y} → ${st.y + 1} ${yeOpen.length ? `<span class="hint">${yeOpen.length} mangler</span>` : '<span class="hint">alt klaret ✓</span>'}</h3>${yeOpen.map(i => yeRow(i, st)).join('')}
    ${yeDone.length ? `<details class="fold rem-done"><summary>✓ ${yeDone.length} klaret</summary>${yeDone.map(i => yeRow(i, st)).join('')}<p class="muted" style="font-size:12.5px;margin:6px 0 0">Punkter med ✅ krydses af automatisk. Sæt selv flueben ved dem, I har gjort i banken.</p></details>` : ''}</div>` : '';
  return `<div class="card" id="remCard"><h2>Huskeliste ${stBadge(n, 'skal gøres', 'Intet presserende')}</h2>
    ${items.length ? items.slice(0, show).map(remRow).join('') : yeOpen.length ? '' : '<p class="muted" style="margin:0">Der er intet, der skal gøres lige nu ✓</p>'}${more > 0 ? `<details class="fold rem-more"><summary>${more} mindre vigtig${more > 1 ? 'e' : 't'}</summary>${items.slice(show).map(remRow).join('')}</details>` : ''}
    ${ye}${remOptHtml(opt, hidden)}</div>`;
}
/* de nærmeste datoer fra familiens årshjul */
function soonCard(){
  const ev = wheelEvents().filter(e => !e.done); if (!ev.length) return '';
  const now = new Date(); let list = ev.filter(e => (e.d - now) / 864e5 <= 30).slice(0, 5); const near = list.length;
  if (!near) list = ev.slice(0, 2); const rest = isMob() ? Math.max(0, list.length - 3) : 0; if (rest) list = list.slice(0, 3);
  return `<div class="card" id="soonCard"><h2>${near ? 'Næste 30 dage' : 'Næste datoer'}</h2>
    ${list.map(e => `<div class="soon"><span class="sd"><b>${e.d.getDate()}</b><small>${MON[e.d.getMonth()].toUpperCase()}</small></span><span class="pn">${esc(isMob() && e.up ? e.t.replace(/^Upload:\s*/, '') : e.t)}${e.note ? `<div class="muted hide-m" style="font-size:12.5px">${esc(e.note)}</div>` : ''}</span><span class="eva ${e.miss && e.miss.length > 1 ? 'two' : ''}">${evAct(e)}</span></div>`).join('')}
    <a class="btn small ghost" href="#oversigt/wheelCard">${rest ? `${rest} mere i årshjulet` : 'Hele årshjulet'} (${ev.length} datoer)</a></div>`;
}
/* måned for måned: saldo, kategorier (totaloverblik) og største betalinger i ét kort */
const MFM = [['saldo', 'Saldo'], ['kat', 'Kategorier'], ['top', 'Største betalinger']];
function mfmCard(b, c){
  const neg = c.end.filter(v => v < 0).length;
  const saldo = `<div class="tscroll"><table class="t"><thead><tr><th></th>${MON.map((m, i) => `<th class="${isRec(b, i) ? 'rch' : ''}">${m}${isRec(b, i) ? ' ✓' : ''}</th>`).join('')}<th>I alt</th></tr></thead><tbody>
    <tr><td>Saldo primo</td>${c.start.map(v => `<td class="num ${v < 0 ? 'neg' : ''}">${fmt(v)}</td>`).join('')}<td></td></tr>
    <tr><td>Indtægter</td>${c.inc.map(v => `<td class="num">${fmt(v)}</td>`).join('')}<td class="num">${fmt(c.incT)}</td></tr>
    <tr><td>Udgifter</td>${c.exp.map(v => `<td class="num">${fmt(v)}</td>`).join('')}<td class="num">${fmt(c.expT)}</td></tr>
    <tr><td>Resultat</td>${c.inc.map((v, m) => `<td class="num ${v - c.exp[m] < 0 ? 'neg' : ''}">${fmt(v - c.exp[m])}</td>`).join('')}<td class="num">${fmt(c.res)}</td></tr>
    <tr class="tot"><td>Saldo ultimo</td>${c.end.map(v => `<td class="num ${v < 0 ? 'neg' : ''}">${fmt(v)}</td>`).join('')}<td class="num">${fmt(c.endBal)}</td></tr>
  </tbody></table></div>`;
  return `<div class="card" id="mfmCard"><h2>Måned for måned <span class="hint">lavest ${kr(c.min)} i ${MONL[c.minM]}<span class="hide-m">${neg ? ` · ${neg} i minus` : ''}</span></span></h2>
    ${segBar('mfm', MFM, 'Visning')}
    ${segPanel('mfm', MFM, 'saldo', saldo)}${segPanel('mfm', MFM, 'kat', totalCard(b, c, true))}${segPanel('mfm', MFM, 'top', wheel(b, c))}</div>`;
}
function chartsCard(b, c){
  const cats = b.categories.filter(x => x.type !== 'income').map(x => ({n: x.name, v: sum(c.byCat[x.id]), id: x.id})).sort((a, b) => b.v - a.v);
  const max = Math.max(1, ...cats.map(x => x.v));
  return `<div class="card" id="chartsCard"><h2>Grafer <span class="hint">saldo og kategorier</span></h2>
    <div class="grid2"><div><h3 class="gh">Saldo ultimo måned <span class="hint">budgetkontoen efter alle betalinger</span></h3>${saldoSummary(b, c)}<div class="chart" id="chSaldo"></div></div>
    <div><h3 class="gh">Indtægter og udgifter pr. måned</h3><div class="legend"><span><i style="background:var(--s1)"></i>Indtægter</span><span><i style="background:var(--s2)"></i>Udgifter</span></div><div class="chart" id="chIE"></div></div></div>
    <h3 class="gh" style="margin-top:18px">Udgifter pr. kategori <span class="hint">pr. år</span></h3>
    ${cats.map(x => `<div class="hbar" data-tip="${esc(x.n)}: ${kr(x.v)} (${Math.round(x.v / c.expT * 100)} % af udgifterne) · ${kr(x.v / 12)}/md"><span class="lb">${esc(x.n)}</span><span class="tr"><i style="width:${(x.v / max * 100).toFixed(1)}%"></i></span><span class="vl">${fmt(x.v)} <span class="muted">${Math.round(x.v / c.expT * 100)}%</span></span></div>`).join('')}</div>`;
}
function compareCard(b){
  const prev = prevBudget(), y = +S.year, nextB = S.years[String(y + 1)];
  if (prev || nextB){
    const A = prev || b, Bb = prev ? b : nextB, ya = prev ? y - 1 : y, yb = prev ? y : y + 1, ca = calc(A), cb = calc(Bb);
    const rows = Bb.categories.map(x => { const pcat = A.categories.find(p => p.id === x.id || p.name === x.name); const a = pcat ? sum(ca.byCat[pcat.id]) : 0, n = sum(cb.byCat[x.id]); return {n: x.name, a, v: n, d: n - a}; });
    const pct = (d, a) => a ? ' <span class="muted" style="font-size:11.5px">' + (d > 0 ? '+' : '') + Math.round(d / a * 100) + ' %</span>' : '';
    const lc = allLines(Bb).map(({l, c: cat}) => { const pl = findLineIn(A, l.id); return {n: l.name, cat, d: sum(l.amounts) - (pl ? sum(pl.l.amounts) : 0)}; }).filter(x => Math.abs(x.d) >= 100).sort((p, q) => Math.abs(q.d) - Math.abs(p.d)).slice(0, 8);
    const dr = cb.res - ca.res;
    return `<div class="card" id="cmpCard"><h2>${prev ? 'Sammenlignet med ' + ya : 'Budget ' + yb + ' mod ' + ya} <span class="hint"><span class="hide-m">resultat </span>${ca.res >= 0 ? '+' : ''}${fmt(ca.res)} → ${cb.res >= 0 ? '+' : ''}${kr(cb.res)}</span></h2><div class="tscroll"><table class="t"><thead><tr><th>Kategori</th><th>${ya}</th><th>${yb}</th><th>Ændring</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td>${esc(r.n)}</td><td class="num">${fmt(r.a)}</td><td class="num">${fmt(r.v)}</td><td class="num">${r.d === 0 ? '–' : (r.d > 0 ? '+' : '') + fmt(r.d) + pct(r.d, r.a)}</td></tr>`).join('')}
      <tr class="tot"><td>Resultat</td><td class="num">${fmt(ca.res)}</td><td class="num">${fmt(cb.res)}</td><td class="num">${(dr > 0 ? '+' : '') + fmt(dr)}</td></tr>
      <tr><td>Startsaldo</td><td class="num">${fmt(ca.start[0])}</td><td class="num">${fmt(cb.start[0])}</td><td></td></tr>
      <tr class="tot"><td>Saldo ultimo december</td><td class="num">${fmt(ca.endBal)}</td><td class="num">${fmt(cb.endBal)}</td><td class="num">${(cb.endBal - ca.endBal > 0 ? '+' : '') + fmt(cb.endBal - ca.endBal)}</td></tr></tbody></table></div>
      ${lc.length ? `<details class="fold" style="margin-top:8px"><summary>Største ændringer pr. post</summary><table class="t" style="margin-top:6px"><tbody>${lc.map(x => `<tr><td>${esc(x.n)} <span class="muted" style="font-size:11.5px">· ${esc(x.cat.name)}</span></td><td class="num">${(x.d > 0 ? '+' : '') + fmt(x.d)}</td></tr>`).join('')}</tbody></table></details>` : ''}</div>`;
  }
  const top = allLines(b, (l, cat) => cat.type !== 'income').map(({l, c: cat}) => ({n: l.name, cat: cat.name, v: sum(l.amounts)})).sort((a, b) => b.v - a.v).slice(0, 10);
  return `<div class="card" id="cmpCard"><h2>Største poster <span class="hint">pr. år</span></h2><div class="tscroll"><table class="t"><tbody>
    ${top.map(x => `<tr><td>${esc(x.n)} <span class="muted" style="font-size:11.5px">· ${esc(x.cat)}</span></td><td class="num">${kr(x.v)}</td><td class="num muted">${kr(x.v / 12)}/md</td></tr>`).join('')}</tbody></table></div></div>`;
}
/* ---------- 5 ÅR FREM ----------
   Hvert år bygges af året før med samme regler som "Nyt budgetår" (slutdatoer, kendte prisændringer, frigjorte penge),
   og oveni lægges det, appen ved kommer: afdragsfrihed der udløber, billån der er betalt, efterskole og børneydelse der stopper. Kun en beregning – intet gemmes i budgetterne. */
const OUT_N = 5, outCfg = () => Object.assign({infl: 2, io: true}, S.hh.outlook || {});
function outYears(s){ const m = String(s || '').replace(',', '.').replace('½', '.5').match(/(\d+)?\s*(\.\d+)?/); return m ? (+(m[1] || 0) + +(m[2] || 0)) : 0; }
/* ekstra ydelse, når en afdragsfri del skal afdrages som annuitet over restløbetiden */
function ioExtra(){
  const out = [], ml = (S.loans || {}).lines || {};
  Object.keys(ml).forEach(id => { const m = ml[id] || {}; (m.parts || []).filter(p => p.afdragsfri && +p.rest > 0 && +p.kupon > 0).forEach(p => { const til = p.afdragsfriTil || m.afdragsfriTil; if (!/^\d{4}-\d{2}/.test(til || '')) return;
    const ty = +til.slice(0, 4), tm = +til.slice(5, 7) - 1, as = String(p.asOf || m.asOf || ''), left = outYears(p.restlobetid), n = Math.round(left && /^\d{4}-\d{2}/.test(as) ? left * 12 - ((ty - +as.slice(0, 4)) * 12 + tm - (+as.slice(5, 7) - 1)) : ((+p.udlob || ty + 20) - ty) * 12 - 6);
    if (n < 12) return; const i = +p.kupon / 1200, rente = p.rest * i, yd = p.rest * i / (1 - Math.pow(1 + i, -n)), nx = tm === 11 ? [ty + 1, 0] : [ty, tm + 1];
    out.push({id, name: p.name, til, t: nx[0] * 12 + nx[1], md: Math.round(yd - rente), rest: +p.rest, n}); }); });
  return out;
}
function outlook(){
  const ys = Object.keys(S.years).filter(y => !S.years[y].draft).map(Number).sort((a, b) => a - b), y0 = Math.min(new Date().getFullYear(), ys[ys.length - 1]), b0 = S.years[y0]; if (!b0) return null;
  const cf = outCfg(), rows = [], tl = incTransfers(b0), np = Math.max(1, tl.length), io = ioExtra(), sim = efsSim(), car = carLoanInfo(b0);
  let b = b0, saldo = calc(b0).endBal;
  const c0 = calc(b0); rows.push({y: y0, res: c0.res, inc: c0.incT, exp: c0.expT, ev: [], saldo, base: true});
  const carEnd = (() => { if (!car || car.l.endDate || car.rest == null || !car.rate || !car.pay) return null; const q = loanRun(car.rest, car.rate, car.pay); if (!q) return null; const a = car.asOf ? new Date(car.asOf + 'T12:00:00') : new Date(); return {t: a.getFullYear() * 12 + a.getMonth() + q.n, pay: sum(car.l.amounts) / 12, l: car.l}; })();
  const inY = (t, y) => Math.max(0, Math.min(12, (y + 1) * 12 - t)); // antal måneder i år y fra og med måned t
  for (let k = 1; k <= OUT_N; k++){
    const y = y0 + k, real = S.years[y] && !S.years[y].draft ? S.years[y] : null, prev = b;
    b = real || buildNextYear(prev, {latest: true, resetOneOff: true, index: cf.infl, indexVar: true, carry: false, raise: false, avgVar: true}).nb;
    const c = calc(b), ev = []; let exp = c.expT, inc = c.incT;
    for (const {l, c: cat} of allLines(prev)){ const e = ymParse(l.endDate); if (!e || cat.type === 'income') continue; const a = sum(l.amounts); if (!a) continue;
      if (e.y === y || (e.y === y - 1 && e.m < 11) || (e.y === y - 1 && e.m === 11)) { const h = findLineIn(b, l.id), d = Math.round((h ? sum(h.l.amounts) : 0) - a); if (d) ev.push({ic: '✓', t: `${l.name} ${e.y === y ? 'slutter ' + MONL[e.m] : 'er betalt'}`, d}); } }
    if (!real){
      io.forEach(x => { const m = inY(x.t, y); if (m && !cf.io) return; if (m){ const d = x.md * m; exp += d; ev.push({ic: '🏠', t: `Afdrag på realkredit (${x.name}), ${m === 12 ? kr(x.md) + '/md' : kr(x.md) + '/md i ' + m + ' mdr.'}`, d, io: true}); } });
      if (carEnd){ const m = inY(carEnd.t, y); if (m){ const d = -Math.round(carEnd.pay * m); exp += d; ev.push({ic: '🚗', t: 'Billånet er betalt' + (m < 12 ? ` fra ${MONL[12 - m]}` : ''), d}); } }
      for (const kd of S.hh.children || []){ const p = ymParse(kd.born); if (!p) continue; const h = childLineFor(b, kd.name), a = h ? sum(h.l.amounts) : 0; if (!a || h.l.endDate) continue;
        const stop = (p.y + 18) * 12 + (String(kd.born).includes('-') ? p.m : 0), m = inY(stop, y); if (m){ const d = Math.round(a * m / 12); inc -= d; ev.push({ic: '🧒', t: `${kd.name} er fyldt 18: ${m < 12 ? 'børneydelsen stopper' : 'ingen børneydelse'}`, d}); } }
    }
    if (sim){ let d = 0; for (let m = 0; m < 12; m++) d += sim.miss[y * 12 + m] || 0; d = Math.round(d); if (d){ const who = sim.kids.filter(x => x.short && Math.floor(x.s0 / 12) <= y && Math.floor((x.s0 + sim.rates - 1) / 12) >= y).map(x => x.name); exp += d; ev.push({ic: '🎒', t: `Efterskole${who.length ? ' ' + who.join(' og ') : ''}, ud over opsparingen`, d}); } }
    const res = inc - exp; saldo += res;
    rows.push({y, res, inc, exp, ev, saldo, real: !!real});
  }
  rows.forEach(x => { x.need = Math.max(0, -x.res) / 12 / np; });
  // fast forhøjelse fra næste år, så årene 1-5 tilsammen går i 0
  const fut = rows.slice(1), even = Math.max(0, -sum(fut.map(x => x.res))) / (12 * fut.length * np);
  return {rows, np, even, io, cf, y0, tl, sim, carEnd};
}
const up50 = v => Math.ceil(v / 50) * 50;
function outCard(){
  let o; try { o = outlook(); } catch (e){ return ''; } if (!o) return '';
  const fut = o.rows.slice(1), worst = fut.reduce((a, x) => x.res < a.res ? x : a, fut[0]), mx = Math.max(1, ...o.rows.map(x => Math.abs(x.res))), last = fut[fut.length - 1];
  const row = x => `<div class="orow"><div class="oh"><b>${x.y}${x.base ? ' <span class="muted" style="font-weight:400">budget</span>' : ''}</b><span class="obar" aria-hidden="true"><i class="${x.res < -DEFICIT_LIMIT ? 'neg' : 'pos'}" style="width:${Math.max(1.5, Math.abs(x.res) / mx * 100).toFixed(1)}%"></i></span><b class="num ${x.res < -DEFICIT_LIMIT ? 'st-crit' : 'st-good'}">${x.res > 0 ? '+' : ''}${kr(Math.round(x.res / 100) * 100)}</b></div>
      ${x.ev.length ? `<ul class="oev">${x.ev.map(e => `<li><span>${e.ic} ${esc(e.t)}</span><span class="num">${e.d > 0 ? '−' : '+'}${kr(Math.abs(Math.round(e.d / 100) * 100))}</span></li>`).join('')}</ul>` : ''}
      ${x.res < -DEFICIT_LIMIT ? `<div class="muted" style="font-size:12.5px">${o.np > 1 ? 'Hver skal' : 'I skal'} sætte ca. <b>${kr(up50(x.need))} mere ind pr. md</b>${x.base ? '' : ' end i ' + o.y0} for at ramme 0.</div>` : ''}</div>`;
  return `<div class="card" id="outCard"><h2>5 år frem <span class="hint">${worst.res < -DEFICIT_LIMIT ? `hårdest i ${worst.y}: ${kr(Math.round(worst.res / 1000) * 1000)}` : 'ser fint ud'}</span></h2>
    <p class="muted" style="margin:0 0 10px;font-size:13.5px">Årets resultat, hvis I ikke ændrer overførslerne. Et skøn – intet ændres i budgettet.</p>
    ${o.io.length && o.cf.io ? `<div class="banner warn">🏠 <b>Afdragsfriheden på realkredit udløber ${dkDate(o.io[0].til)}.</b> Fortsætter lånet med afdrag, stiger ydelsen ca. <b>${kr(Math.round(sum(o.io.map(x => x.md)) / 100) * 100)} om måneden</b>. Tal med banken i god tid om ny afdragsfrihed eller omlægning. <a href="#besparelser/loanCard">Se lånet</a></div>` : ''}
    <div class="olst">${o.rows.map(row).join('')}</div>
    ${o.even > 50 ? `<div class="box" style="margin-top:10px"><h4>Hvis I vil fordele det jævnt</h4><p style="margin:0;font-size:14px">Ca. <b>${kr(up50(o.even))} mere pr. person pr. md</b> i alle årene ${fut[0].y}–${last.y} dækker det hele. De første år bliver der overskud, som I lægger til side til de dyre år.</p></div>` : ''}
    <div class="row2" style="margin-top:12px"><label class="field">Prisstigninger pr. år<select class="inp" data-outl="infl">${[0, 1, 2, 3, 4].map(v => `<option value="${v}" ${+o.cf.infl === v ? 'selected' : ''}>${v} %</option>`).join('')}</select></label>
    ${o.io.length ? `<label class="field">Realkredit efter ${o.io[0].til.slice(0, 4)}<select class="inp" data-outl="io"><option value="1" ${o.cf.io ? 'selected' : ''}>Afdrag begynder</option><option value="0" ${o.cf.io ? '' : 'selected'}>Ny afdragsfrihed</option></select></label>` : ''}</div>
    <details class="fold" style="margin-top:10px"><summary>Sådan er det regnet</summary><ul class="muted" style="margin:6px 0 0;padding-left:18px;font-size:13px">
      <li>Hvert år bygger på året før med slutdatoer og kendte prisændringer. Udgifter og forsikringer stiger med den valgte procent. Lån, opsparing, overførsler og børneydelse holdes uændrede.</li>
      ${o.io.map(x => `<li>${esc(x.name)}: restgæld ${kr(x.rest)} afdrages over ${Math.round(x.n / 12 * 2) / 2 === Math.round(x.n / 12) ? Math.round(x.n / 12) : String(Math.round(x.n / 12 * 2) / 2).replace('.', ',')} år. Tallet er før skat, og bidrag og kurs er ikke med.</li>`).join('')}
      ${o.sim ? `<li>Efterskole: priserne er ${o.sim.kids.every(k => k.known) ? 'jeres egne' : 'skøn'}, og opsparingen fortsætter som nu. Når den sidste rate er betalt i ${ymLabel(ymStr(Math.floor(o.sim.end / 12), o.sim.end % 12))}, kan de ${kr(o.sim.monthly)} om måneden bruges til andet. Det er ikke regnet med.</li>` : ''}
      ${o.carEnd ? `<li>Billånet er betalt ca. ${ymLabel(ymStr(Math.floor((o.carEnd.t - 1) / 12), (o.carEnd.t - 1) % 12))} med den nuværende ydelse.</li>` : ''}
      <li>Uforudsete udgifter, lønstigninger og skat er ikke med.</li></ul></details></div>`;
}
document.addEventListener('change', e => { const k = e.target && e.target.dataset && e.target.dataset.outl; if (!k) return; S.hh.outlook = Object.assign({}, S.hh.outlook, {[k]: k === 'io' ? e.target.value === '1' : +e.target.value}); saveHH(); const c = $('#outCard'); if (c){ const d = c.classList.contains('collapsed'); c.outerHTML = outCard(); addCardToggles(); const n = $('#outCard'); if (n && !d && n.classList.contains('collapsed')) n.querySelector('.ctog').click(); } });
/* ---------- FAMILIE ---------- */
function vFamily(){
  const b = B();
  const P = [['b', 'Børn', childCard(b)], ['e', 'Efterskole', efsCard(b)], ['o', 'Opsparing', kidSaveCard() + goalsHtml(b)], ['c', 'Biler', carCard()]].filter(x => x[2]), FS = P.map(x => x.slice(0, 2));
  const h = P.length > 1 ? segBar('fam', FS, 'Familie') + P.map(x => segPanel('fam', FS, x[0], x[2])).join('') : P.map(x => x[2]).join('');
  return `<h1>Familie</h1><p class="sub">Børn og ydelser, efterskole, børneopsparing, opsparingsmål og biler.</p>` + (h || '<div class="card"><p class="muted" style="margin:0">Intet at vise endnu.</p></div>');
}
function tile(l, v, d){ return `<div class="tile"><div class="l">${l}</div><div class="v num">${v}</div><div class="d">${d}</div></div>`; }
function wheel(b, c){
  return `<div class="wheel">${MON.map((mn, m) => {
    const items = allLines(b, (l, cat) => cat.type !== 'income' && (+l.amounts[m] || 0) > 0).map(({l}) => ({n: l.name, v: +l.amounts[m]})).sort((a, b) => b.v - a.v).slice(0, 3);
    return `<div class="wm"><div class="h"><span>${MONL[m][0].toUpperCase() + MONL[m].slice(1)}</span><span class="num">${fmt(c.exp[m])}</span></div>
      ${items.map(i => `<div class="it"><span>${esc(i.n)}</span><span class="num">${fmt(i.v)}</span></div>`).join('')}
      ${isRec(b, m) ? '<div class="it st-good"><span>✓ Afstemt</span><span></span></div>' : ''}</div>`;
  }).join('')}</div>`;
}
function topExp(b, m, n = 3){ return allLines(b, (l, c) => c.type !== 'income').map(({l}) => ({n: l.name, v: +l.amounts[m] || 0})).filter(x => x.v > 0).sort((a, b2) => b2.v - a.v).slice(0, n); }
const bufferAmt = () => +(S.hh && S.hh.buffer) || 5000;
/* Kassekredit: saldoen må gå i minus ned til -kredit + luft (bufferen er så den luft, der altid skal være fri) */
const creditAmt = () => Math.max(0, +(S.hh && S.hh.credit) || 0);
const creditRate = () => { const r = S.hh && S.hh.creditRate; return r != null && r !== '' && isFinite(+r) ? +r : null; };
const floorAmt = () => bufferAmt() - creditAmt();
const freeTxt = min => kr(Math.max(0, min + creditAmt())) + ' fri på kassekreditten';
function creditCost(c){ const r = creditRate(); if (r == null) return null; return Math.round(c.end.reduce((t, v) => t + Math.max(0, -v), 0) * r / 100 / 12); }
/* Budgetposten "Renter" (Diverse) – renter på kassekreditten trækkes kvartalsvis (marts, juni, september, december) */
const renterLine = b => (allLines(b, (l, c) => c.type === 'expense' && /^renter$/i.test(String(l.name).trim()))[0] || {}).l || null;
function creditInterestPlan(b){
  const r = creditRate(), cr = creditAmt(), rl = renterLine(b); if (r == null || !cr || !rl) return null;
  const c = calc(b), cur = rl.amounts.map(v => +v || 0), out = cur.slice(); let removed = 0, added = 0, acc = 0;
  let prev = c.start[0];
  for (let m = 0; m < 12; m++){
    removed += cur[m]; const bal = c.end[m] + removed - added;   // saldo uden den nuværende rentepost, men med de nye renter
    const avg = (prev + bal) / 2; prev = bal;                   // gennemsnitssaldo i måneden (penge ind og ud hen over måneden)
    if (isRec(b, m)){ added += cur[m]; acc = 0; continue; }      // afstemte måneder er faktiske tal
    acc += Math.max(0, -avg) * r / 100 / 12;
    if (m % 3 === 2){ out[m] = Math.round(acc); added += out[m]; acc = 0; } else out[m] = 0;
  }
  /* Saldoen er ofte lavere midt i måneden end ved udgangen – er sidste års faktiske renter højere, bruges de som skøn */
  const pb = S.years[String(+b.year - 1)], pl = pb && renterLine(pb), pv = pl ? pl.amounts.map(v => +v || 0) : null, prevT = pv ? Math.round(sum(pv)) : null;
  const calcT = sum(out); let basis = 'calc';
  if (pv && prevT > calcT){ for (let m = 0; m < 12; m++) if (!isRec(b, m)) out[m] = Math.round(Math.max(out[m], pv[m])); basis = 'prev'; }
  const diff = out.some((v, m) => Math.abs(v - cur[m]) >= 1), tot = sum(out), curT = sum(cur);
  return {line: rl, cur, out, tot, curT, prevT, calcT, basis, diff: diff && Math.abs(tot - curT) >= 25};
}
function bufferPlan(b, c){
  const buf = bufferAmt(), ny = S.years[String(+b.year + 1)];
  /* Hvor langt under startsaldoen når næste år (eller samme profil som i år, hvis næste år ikke findes)? */
  let rel, relM, relY;
  if (ny){ const c1 = calc(ny), st = startOf(ny); rel = c1.min - st; relM = c1.minM; relY = +b.year + 1; }
  else { rel = c.min - startOf(b); relM = c.minM; relY = +b.year + 1; }
  /* Med kassekredit flyttes kun penge, der ikke skaber minus næste år – renten på kreditten er højere end opsparingens afkast */
  const keep = Math.max(0, Math.ceil(((creditAmt() ? 0 : buf) - Math.min(0, rel)) / 1000) * 1000), move = Math.floor((c.endBal - keep) / 1000) * 1000;
  return {buf, keep, move, relM, relY, est: !ny};
}
function bufferCard(b, c){
  const pl = bufferPlan(b, c), exp = c.expT, pct = exp ? c.res / exp * 100 : 0, lo = Math.round(exp * 0.01 / 1000) * 1000, hi = Math.round(exp * 0.02 / 1000) * 1000;
  const cr = creditAmt(), fl = floorAmt(), short = fl - c.min, rc = recCount(b), negN = c.end.filter(v => v < 0).length, cost = cr ? creditCost(c) : null;
  const resTxt = c.res < -DEFICIT_LIMIT ? `<span class="st-crit">${kr(c.res)}</span> – målet er 0, ellers bruges startsaldoen på ${kr(c.start[0])}, og ${+b.year + 1} starter med et efterslæb. Se forslaget om at hæve overførslerne` : c.res < 0 ? `${kr(c.res)} – tæt på målet 0 ✓` : pct < 1 ? `+${kr(c.res)} (${pct.toFixed(1).replace('.', ',')} % af udgifterne) – lidt lavt` : pct <= 3 ? `<span class="st-good">+${kr(c.res)} (${pct.toFixed(1).replace('.', ',')} %) ✓</span>` : `+${kr(c.res)} (${pct.toFixed(1).replace('.', ',')} %) – højere end nødvendigt`;
  return `<div class="card"><h2 style="display:flex;gap:8px;align-items:center"><span style="flex:1">${cr ? 'Buffer og kassekredit' : 'Buffer på budgetkontoen'}</span><button class="btn small ghost" data-act="bufferEdit">${cr ? 'Ret' : 'Ret buffer'}</button></h2>
    <div class="tiles t3">${tile('Laveste saldo', `<span class="${c.min < fl ? 'st-crit' : c.min < 0 ? '' : 'st-good'}">${kr(c.min)}</span>`, 'i ' + MONL[c.minM] + (cr ? ' · ' + freeTxt(c.min) : ' · mål mindst ' + kr(pl.buf)))}${tile('Årets resultat', `<span class="${c.res < -DEFICIT_LIMIT ? 'st-crit' : 'st-good'}">${c.res >= 0 ? '+' : ''}${kr(c.res)}</span>`, `mål 0 kr · startsaldo ${kr(c.start[0])} bliver stående`)}${tile('Saldo ultimo december', kr(c.endBal), pl.move > 0 ? 'heraf kan ca. ' + kr(pl.move) + ' flyttes' : 'skal blive stående')}</div>
    <p style="margin:0 0 6px;font-size:14px"><b>Resultat:</b> ${resTxt}.</p>
    ${short > 0 && !isRec(b, c.minM) ? (() => { const from = Math.max(0, (b.rec || []).findIndex(x => !x)), n = c.minM - from + 1, per = Math.ceil(short / Math.max(1, n) / 10) * 10;
      return `<div class="banner warn">Saldoen kommer ned på <b>${kr(c.min)}</b> i ${MONL[c.minM]} – ${cr ? `så er der kun ${freeTxt(c.min)}, og I vil have mindst ${kr(pl.buf)} luft` : `${kr(short)} under bufferen på ${kr(pl.buf)}`}. Det kan dækkes ved at hæve de faste overførsler med ca. <b>${kr(per)}/md i alt</b> i ${n > 1 ? MONL[from] + '–' + MONL[c.minM] : MONL[c.minM]}, eller ved at lade lidt mere stå på kontoen ved årsskiftet.</div>`; })() : ''}
    ${(ip => ip ? `<p style="margin:0 0 6px;font-size:14px"><b>Posten Renter:</b> ${ip.curT ? kr(ip.curT) + ' i budgettet' : 'tom i budgettet'} · forventet ca. <b>${kr(ip.tot)}</b>${(q => q ? ' (' + q + ')' : '')(ip.out.map((v, m) => v && !isRec(b, m) ? MON[m] + ' ' + fmt(v) : '').filter(Boolean).join(', '))} ${ip.basis === 'prev' ? ` – ud fra ${+b.year - 1}, hvor renterne blev ${kr(ip.prevT)} (saldoen er lavere midt i måneden, end budgettet kan se; beregnet ud fra saldoen alene ca. ${kr(ip.calcT)})` : ` ved ${String(creditRate()).replace('.', ',')} %${ip.prevT ? ` · ${+b.year - 1}: ${kr(ip.prevT)}` : ''}`}.${ip.diff ? ` <button class="btn small" data-act="renterApply" data-y="${esc(b.year)}">Læg i posten Renter</button>` : ' ✓'}</p>` : '')(cr ? creditInterestPlan(b) : null)}
    ${cr ? `<p style="margin:0 0 6px;font-size:14px"><b>Kassekredit:</b> ${kr(cr)}${c.min < 0 ? ` – saldoen er i minus i ${negN} måned${negN > 1 ? 'er' : ''} og kommer ned på ${kr(c.min)} i ${MONL[c.minM]}. Det er helt i orden${creditRate() != null && renterLine(b) ? ' – renterne står under Posten Renter' : cost != null ? `; renten koster ca. <b>${kr(cost)}</b> i ${esc(b.year)} ved ${String(creditRate()).replace('.', ',')} %` : ' – minus koster renter på kassekreditten (skriv renten under Ret, så regner appen prisen ud og kan fylde posten Renter)'}.` : ' – saldoen kommer ikke i minus i år.'}</p>` : ''}
    <p style="margin:0;font-size:14px"><b>Ved årets udgang${rc < 12 ? ' (prognose)' : ''}:</b> ${pl.move > 0 ? `Behold ca. <b>${kr(pl.keep)}</b> som startsaldo for ${pl.relY}, så saldoen ${cr ? `ikke går i minus i ${MONL[pl.relM]} ${pl.relY} (minus på kassekreditten koster mere i renter, end opsparingen giver)` : `ikke kommer under ${kr(fl)} i ${MONL[pl.relM]} ${pl.relY}`}. De resterende ca. <b>${kr(pl.move)}</b> kan flyttes til opsparing (fx buffer eller ferie).` : `Lad hele saldoen stå – der skal ca. ${kr(pl.keep)} til for at komme igennem ${MONL[pl.relM]} ${pl.relY} ${cr ? 'uden minus' : 'med ' + kr(pl.buf) + ' i buffer'}. ${cr ? 'Kassekreditten tager de måneder, hvor det ikke rækker.' : ''}`}${pl.est ? ` <span class="muted">(Skønnet ud fra ${esc(b.year)}, da budget ${pl.relY} ikke findes endnu.)</span>` : ''}</p>
    ${(sp => sp ? `<div class="banner ${sp.done ? '' : 'warn'}" style="margin-top:8px">${sp.done ? '✓' : '🏦'} ${kr(sp.amt)} er lagt ind som flyttet til ${esc(sp.to)} (${MONL[sp.tm]} ${sp.ty})${sp.done ? ' og overført i banken.' : ` – <b>husk overførslen i banken</b>. <button class="btn small primary" data-act="surplusDone" data-y="${esc(b.year)}">Gjort ✓</button>`}</div>` : pl.move >= 1000 ? `<div style="margin-top:8px"><button class="btn small primary" data-act="surplusMove" data-y="${esc(b.year)}">Flyt ${kr(pl.move)} til opsparing…</button></div>` : '')((S.hh.surplus || {})[b.year])}
    <p class="muted" style="font-size:12.5px;margin:6px 0 0">Sænk først de faste overførsler, hvis der er overskud ud over bufferen to år i træk – priserne stiger som regel året efter.</p></div>`;
}
function bufferModal(){
  const rt = creditRate();
  openModal(`<h2>Buffer og kassekredit</h2><p class="muted" style="margin:0 0 10px">Har budgetkontoen en kassekredit, må saldoen gerne gå i minus. Bufferen er så den luft, der altid skal være fri på kreditten. Uden kassekredit er bufferen det mindste, saldoen bør være.</p>
    <div class="row2"><label class="field">Kassekredit (kr)<input class="inp num" id="bfCr" inputmode="decimal" value="${creditAmt() ? fmt(creditAmt()) : ''}" placeholder="0 = ingen"></label>
    <label class="field">Rente på kassekredit (%)<input class="inp num" id="bfRt" inputmode="decimal" value="${rt != null ? String(rt).replace('.', ',') : ''}" placeholder="valgfri"></label></div>
    <label class="field" style="margin-top:6px">Buffer / luft (kr)<input class="inp num" id="bfAmt" inputmode="decimal" value="${fmt(bufferAmt())}"></label>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="bfSave">Gem</button></div>`, () => {
    MODAL_ACTS = { bfSave(){ const v = parseNum($('#bfAmt').value), cs = $('#bfCr').value.trim(), rs = $('#bfRt').value.trim(), cv = cs ? parseNum(cs) : 0, rv = rs ? parseNum(rs) : null;
      if (isNaN(v) || v < 0 || isNaN(cv) || cv < 0 || (rv != null && (isNaN(rv) || rv < 0))) return;
      S.hh = Object.assign({}, S.hh, {buffer: Math.round(v), credit: Math.round(cv), creditRate: rv}); saveHH(); closeModal(); render(); toast('Gemt ✓'); } };
  });
}
/* Hvilket år skal et overskud flyttes for? December i år, eller januar–februar for sidste år */
function surplusYear(){ const n = new Date(), m = n.getMonth(), y = n.getFullYear(); return m === 11 ? String(y) : m <= 1 ? String(y - 1) : null; }
function surplusModal(y){
  const b = S.years[y]; if (!b) return; const pl = bufferPlan(b, calc(b));
  const ny = S.years[String(+y + 1)], ty0 = !isRec(b, 11) || !ny ? String(y) : String(+y + 1), tm0 = ty0 === String(y) ? 11 : 0;
  const savs = yy => allLines(S.years[yy], (l, c) => c.type === 'savings' && !l.oneOff).map(x => x.l.name);
  openModal(`<h2>Flyt overskud til opsparing</h2><p class="muted" style="margin:0 0 10px">Saldoen ultimo december ${esc(y)} er ca. ${kr(calc(b).endBal)}. Der skal blive ca. ${kr(pl.keep)} stående, så ${creditAmt() ? 'saldoen ikke går i minus' : 'bufferen på ' + kr(pl.buf) + ' holder'} i ${MONL[pl.relM]} ${pl.relY}.</p>
    <div class="row2"><label class="field">Beløb (kr)<input class="inp num" id="spAmt" inputmode="decimal" value="${fmt(Math.max(0, pl.move))}"></label>
    <label class="field">Til opsparing<select class="inp" id="spTo">${savs(ty0).map(n => `<option>${esc(n)}</option>`).join('')}</select></label></div>
    <div class="row2" style="margin-top:8px"><label class="field">Budgetår<select class="inp" id="spY">${[String(y), ny ? String(+y + 1) : null].filter(Boolean).map(v => `<option ${v === ty0 ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="field">Måned<select class="inp" id="spM">${MONL.map((m, i) => `<option value="${i}" ${i === tm0 ? 'selected' : ''}>${m}</option>`).join('')}</select></label></div>
    <p class="muted" style="font-size:12.5px;margin:8px 0 0">Beløbet lægges ind som en engangspost under opsparing i budgettet, og Huskelisten minder jer om at lave overførslen i banken, indtil I trykker Gjort.</p>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="spGo">Læg ind</button></div>`, () => {
    MODAL_ACTS = { spGo(){ const amt = Math.round(parseNum($('#spAmt').value)), ty = $('#spY').value, tm = +$('#spM').value, to = $('#spTo').value.replace(/^overf(ø|oe)rt til\s*/i, ''); if (!amt || amt < 0 || !to) return;
      const tb = S.years[ty], sc = tb.categories.find(c => c.type === 'savings'); if (!sc) { toast('Ingen opsparingskategori i ' + ty); return; }
      const id = 'overskud-' + y; let ln = sc.lines.find(l => l.id === id);
      if (!ln){ ln = {id, name: `Overskud ${y} flyttet til opsparing`, amounts: Array(12).fill(0), oneOff: true}; sc.lines.push(ln); }
      ln.amounts[tm] = (+ln.amounts[tm] || 0) + amt; ln.note = `Til ${to}`; saveYear(ty);
      S.hh = Object.assign({}, S.hh, {surplus: Object.assign({}, S.hh.surplus, {[y]: {amt, to, ty, tm, date: todayStr(), done: false}})}); saveHH();
      closeModal(); render(); toast(`${kr(amt)} lagt ind – husk overførslen i banken`); } };
  });
}
function transferLines(b){
  const out = [];
  for (const c of b.categories) for (const l of c.lines){ if (l.oneOff || !l.amounts.some(v => +v)) continue;
    const dir = c.type === 'income' ? (/overf(ø|oe)r/i.test(l.name) ? 'in' : null) : c.type === 'savings' ? 'save' : /overf(ø|oe)r/i.test(l.name) ? 'out' : viaSalary(l) ? 'lon' : null;
    if (dir) out.push({c, l, dir, ch: transferChanges(b, l)}); }
  return out;
}
function transferChanges(b, l){
  const pb = S.years[String(+b.year - 1)], ph = pb && findLineIn(pb, l.id); let cur = ph ? (ph.l.amounts.map(v => +v || 0).filter(v => v).slice(-1)[0] || null) : null; const ch = [];
  l.amounts.forEach((v, m) => { v = +v || 0; if (!v) return; if (cur != null && v !== cur) ch.push({m, from: cur, to: v}); cur = v; });
  return ch;
}
function easterDate(y){ const a = y % 19, b2 = Math.floor(y / 100), c = y % 100, d = Math.floor(b2 / 4), e = b2 % 4, f = Math.floor((b2 + 8) / 25), g = Math.floor((b2 - f + 1) / 3), h = (19 * a + b2 - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da); }
function dkBankHolidays(y){ const e = easterDate(y), add = n => { const d = new Date(e); d.setDate(d.getDate() + n); return d; };
  return [new Date(y, 0, 1), add(-3), add(-2), add(1), add(39), add(40), add(50), new Date(y, 5, 5), new Date(y, 11, 24), new Date(y, 11, 25), new Date(y, 11, 26), new Date(y, 11, 31)].map(d => d.toDateString()); }
function lastBankDay(y, m){ const hol = dkBankHolidays(y); const d = new Date(y, m + 1, 0); while (d.getDay() === 0 || d.getDay() === 6 || hol.includes(d.toDateString())) d.setDate(d.getDate() - 1); return d; }
const WD = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
const bankDayTxt = d => `${WD[d.getDay()]} ${d.getDate()}. ${MONL[d.getMonth()]} ${d.getFullYear()}`;
const trKey = (y, lid, m) => `${y}-${lid}-${m}`;
/* Kommende ændringer i faste overførsler – vises fra ca. 45 dage før sidste bankdag i måneden og til de er markeret som rettet */
function transferAlerts(){
  const now = new Date(), done = S.hh.trDone || {}, out = [], y0 = now.getFullYear();
  [y0, y0 + 1].forEach(y => { const b = S.years[String(y)]; if (!b) return;
    transferLines(b).forEach(x => x.ch.forEach(c => { const d = lastBankDay(y, c.m), days = (d - now) / 864e5, key = trKey(y, x.l.id, c.m);
      if (days > -3 && days <= 45 && !done[key]) out.push({x, c, d, key, y}); })); });
  return out.sort((a, b) => a.d - b.d);
}
const stBadge = (n, todo, doneTxt) => n == null ? '' : n > 0 ? `<span class="badge warn stb">⚠ ${n} ${todo}</span>` : `<span class="badge good stb">✓ ${doneTxt}</span>`;
function trState(y, lid, c){ const k = trKey(y, lid, c.m), dn = (S.hh.trDone || {})[k], d = lastBankDay(+y, c.m), t0 = new Date(); t0.setHours(0, 0, 0, 0);
  return {k, d, dn, past: !dn && d < t0, open: !dn && d >= t0}; }
function transfersCard(b){
  const list = transferLines(b); if (!list.length) return '';
  const G = [['in', 'Fra lønkonti til budgetkontoen'], ['lon', 'Fra budgetkontoen til lønkontoen'], ['out', 'Fra budgetkontoen til andre konti'], ['save', 'Fra budgetkontoen til opsparing']];
  const nCh = list.filter(x => x.ch.some(c => trState(b.year, x.l.id, c).open)).length, nAll = list.filter(x => x.ch.length).length;
  const now = new Date(), cm = +b.year === now.getFullYear() ? now.getMonth() : +b.year < now.getFullYear() ? 11 : -1;
  const amt = x => { const sc = detectSchedule(x.l.amounts), a = x.l.amounts.map(v => +v || 0), first = a.find(v => v) || 0, cur = cm >= 0 ? (a.slice(0, cm + 1).filter(v => v).pop() || first) : first; return sc.f === 1 ? `${fmt(cur)} kr/md` : `${fmt(cur)} kr ${schedLabel(sc)}`; };
  const chg = (x, c) => { const st = trState(b.year, x.l.id, c), ok = st.dn || st.past;
    return `<span class="trc"><span class="flag ${ok ? '' : c.to > c.from ? 'up' : 'dn'}" title="Første gang ${bankDayTxt(st.d)} (sidste bankdag)">${ok ? '✓ ' : ''}Fra ${MONL[c.m]}: ${fmt(c.from)} → ${fmt(c.to)}${st.dn ? ' · rettet ' + esc(dkDate(st.dn)) : st.past ? ' · gennemført' : ''}</span>${st.dn ? `<button class="btn small ghost" data-act="trUndo" data-y="${esc(st.k)}" title="Markér som ikke rettet">Fortryd</button>` : st.open ? `<button class="btn small primary" data-act="trDone" data-y="${esc(st.k)}" title="Markér som rettet i netbanken">Rettet ✓</button>` : ''}</span>`; };
  const row = x => `<div class="trrow"><span class="trn">${esc(x.l.name)}</span><span class="num tra">${amt(x)}</span>${x.ch.length ? `<span class="trcs">${x.ch.map(c => chg(x, c)).join('')}</span>` : ''}</div>`;
  return `<div class="card" id="trCard" data-done="${nCh ? 0 : 1}"><h2>Faste overførsler ${nCh ? stBadge(nCh, 'skal rettes') : stBadge(0, '', nAll ? 'Alt rettet' : 'Ingen ændringer')}<span class="hint">${esc(b.year)} · sidste bankdag i måneden</span></h2>
    ${nCh ? `<div class="banner warn"><b>${nCh} ${nCh > 1 ? 'overførsler' : 'overførsel'} skal rettes i banken</b> – tryk “Rettet ✓”, når det er gjort i netbanken.</div>` : nAll ? `<p class="st-good" style="margin:0 0 6px">✓ Alle ændringer i ${esc(b.year)} er rettet i netbanken.</p>` : `<p class="muted" style="margin:0 0 6px">Ingen af de faste overførsler ændrer sig i ${esc(b.year)}.</p>`}
    <div class="trgrid">${G.map(([k, t]) => { const g = list.filter(x => x.dir === k); return g.length ? `<div><h4 style="margin:10px 0 2px">${t}</h4>${g.map(row).join('')}</div>` : ''; }).join('')}</div>
    <p class="muted" style="font-size:12.5px;margin:8px 0 0">Poster uden mærke er uændrede. Poster der trækkes fra lønkontoen, markeres i postens indstillinger (“Trækkes fra lønkontoen”).</p></div>`;
}
function yearEndState(){
  const n = new Date(), m = n.getMonth(), Y = m >= 10 ? n.getFullYear() : m === 0 ? n.getFullYear() - 1 : null; if (Y == null) return null;
  const b = S.years[String(Y)]; if (!b) return null; const nb = S.years[String(Y + 1)], man = ((S.hh.yearEnd || {})[Y]) || {};
  const pl = bufferPlan(b, calc(b)), sp = (S.hh.surplus || {})[Y];
  const nbJan = nb ? transferLines(nb).filter(x => x.ch.some(c => c.m === 0)) : [], nbTr = nbJan.length, nbTrOk = nbTr && nbJan.every(x => (S.hh.trDone || {})[trKey(Y + 1, x.l.id, 0)]);
  const insJF = insLines(b).filter(({l}) => { const mm = (S.ins.lines || {})[l.id]; return mm && (+mm.renewal === 1 || +mm.renewal === 2) && viaOf(l) === 'selskab' && sum(l.amounts); }).map(({l}) => l.name);
  const kids = (S.hh.children || []).map(k => childLineFor(b, k.name)).filter(Boolean), kidsOk = kids.every(h => knownChange(h.l, Y + 1));
  const items = [
    {k: 'rec', t: `Afstem december ${Y}`, done: isRec(b, 11), act: `<button class="btn small" data-act="yeGo" data-y="${Y}" data-t="afstem">Afstem</button>`},
    {k: 'draft', t: `Godkend budget ${Y + 1}`, done: !!nb && !nb.draft, act: nb ? `<button class="btn small" data-act="gotoYear" data-y="${Y + 1}">Gennemse</button>` : `<button class="btn small" data-act="newYear">Opret</button>`},
    {k: 'tr', t: `Ret de faste overførsler i netbanken til ${Y + 1}${nbTr ? ` – ${nbTr} ændres fra januar` : ''}`, man: !nbTrOk, done: !!man.tr || !!nbTrOk, act: nb ? `<button class="btn small ghost" data-act="yeGo" data-y="${Y + 1}" data-t="oversigt" data-h="trCard">Vis</button>` : ''},
    {k: 'sp', t: pl.move >= 1000 || sp ? `Flyt overskud ud over bufferen${sp ? ` – ${kr(sp.amt)} til ${sp.to}` : ` – ca. ${kr(pl.move)}`} og lav overførslen i banken` : 'Overskud: intet at flytte – lad saldoen stå', done: sp ? !!sp.done : pl.move < 1000, act: sp && !sp.done ? `<button class="btn small primary" data-act="surplusDone" data-y="${Y}">Gjort ✓</button>` : !sp && pl.move >= 1000 ? `<button class="btn small primary" data-act="surplusMove" data-y="${Y}">Flyt</button>` : ''},
    {k: 'ins', t: insJF.length ? `Tjek forsikringer med hovedforfald i januar–februar: ${insJF.join(', ')}` : 'Ingen selskabsforsikringer med hovedforfald i januar–februar', man: !!insJF.length, done: !insJF.length || !!man.ins, act: insJF.length ? '<a class="btn small ghost" href="#forsikringer">Vis</a>' : ''},
    {k: 'kids', t: kids.length ? `Notér nye satser for børne- og ungeydelse i ${Y + 1}` : 'Ingen børneydelser at tjekke', done: kidsOk, act: kids.length && !kidsOk ? `<button class="btn small ghost" data-act="yeGo" data-y="${Y}" data-t="oversigt">Vis</button>` : ''}
  ];
  return {y: Y, items, left: items.filter(i => !i.done).length};
}
function yearEndCard(){
  const st = yearEndState(); if (!st || (S.year !== String(st.y) && S.year !== String(st.y + 1))) return '';
  const done = st.items.length - st.left;
  return `<div class="card" id="yeCard" data-done="${st.left ? 0 : 1}"><h2>Årsskifte ${st.y} → ${st.y + 1} ${stBadge(st.left, 'mangler', 'Alt klaret')}</h2>
    ${st.items.map(i => `<div class="idea" style="padding:7px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap">${i.man ? `<input type="checkbox" data-act="yeCheck" data-y="${st.y}" data-k="${i.k}" ${i.done ? 'checked' : ''} aria-label="${esc(i.t)}" style="width:18px;height:18px">` : `<span aria-hidden="true" style="width:18px;text-align:center">${i.done ? '✅' : '◌'}</span>`}<span style="flex:1;min-width:200px;${i.done ? 'color:var(--ink-3);text-decoration:line-through' : ''}">${esc(i.t)}</span>${i.done ? '' : i.act}</div>`).join('')}
    <p class="muted" style="font-size:12.5px;margin:6px 0 0">Punkter med ✅ krydses af automatisk. Sæt selv flueben ved dem, I har gjort i banken.</p></div>`;
}
function saldoSummary(b, c){
  const neg = c.end.map((v, m) => v < 0 ? m : -1).filter(m => m >= 0), big = topExp(b, c.minM);
  return `<p style="margin:-4px 0 8px;font-size:13.5px;color:var(--ink-2)">Laveste saldo <b class="${c.min < floorAmt() || (!creditAmt() && c.min < 0) ? 'st-crit' : ''}">${kr(c.min)}</b> i ${MONL[c.minM]}${big.length ? ` (bl.a. ${big.map(x => esc(x.n) + ' ' + fmt(x.v)).join(', ')})` : ''}. ${neg.length ? (creditAmt() ? `${neg.length} måned${neg.length > 1 ? 'er' : ''} i minus på kassekreditten (${neg.map(m => MON[m]).join(', ')}) – laveste ${freeTxt(c.min)}.` : `<b>${neg.length} måned${neg.length > 1 ? 'er' : ''} i overtræk</b>: ${neg.map(m => MON[m]).join(', ')}.`) : 'Ingen måneder i minus.'}</p>`;
}
function niceMax(v){ if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
const tick = v => Math.abs(v) >= 10000 ? (v / 1000).toString().replace('.', ',') + 'K' : fmt(v);
function drawCharts(){
  const b = B(); if (!b) return; const c = calc(b);
  // Saldo chart
  const el = $('#chSaldo');
  if (el){
    const W = Math.max(300, el.clientWidth), H = 236, L = 46, R = 8, T = 14, Bm = 22;
    const vals = c.end; const hi = niceMax(Math.max(0, ...vals)), lo = Math.min(0, ...vals) < 0 ? -niceMax(-Math.min(...vals)) : 0;
    const y = v => T + (hi - v) / (hi - lo) * (H - T - Bm); const bw = (W - L - R) / 12, barW = Math.min(24, bw * .6), narrow = bw < 30;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Saldo ultimo hver måned">`;
    const ticks = [0, hi / 2, hi]; if (lo < 0 && -lo / (hi - lo) > 0.07) ticks.push(lo);
    ticks.forEach(t => { s += `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" stroke="var(--grid)" stroke-width="1"/><text x="${L - 6}" y="${y(t) + 4}" text-anchor="end">${tick(t)}</text>`; });
    s += `<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" stroke="var(--ink-3)" stroke-width="1"/>`;
    vals.forEach((v, m) => {
      const cx = L + bw * m + bw / 2, x = cx - barW / 2, y0 = y(0), y1 = y(v), hgt = Math.max(1, Math.abs(y1 - y0)), neg = v < 0;
      const r = Math.min(4, hgt);
      const top = neg ? y0 : y1;
      const path = neg ? `M${x},${top} h${barW} v${hgt - r} q0,${r} -${r},${r} h-${barW - 2 * r} q-${r},0 -${r},-${r} z` : `M${x},${top + hgt} v-${hgt - r} q0,-${r} ${r},-${r} h${barW - 2 * r} q${r},0 ${r},${r} v${hgt - r} z`;
      s += `<path d="${path}" fill="${neg ? (creditAmt() && v >= floorAmt() ? 'var(--warn)' : 'var(--crit)') : 'var(--s1)'}" ${m === c.minM && v < hi ? 'stroke="var(--ink)" stroke-width="1.5"' : ''}/>`;
      if (neg) s += `<text x="${cx}" y="${y0 - 5}" text-anchor="middle" style="fill:var(--ink-2);font-weight:600">${narrow ? tick(v) : fmt(v)}</text>`;
      s += `<text x="${cx}" y="${H - 6}" text-anchor="middle">${narrow ? MON[m][0] : MON[m]}</text>`;
      s += `<rect x="${L + bw * m}" y="${T}" width="${bw}" height="${H - T - Bm}" fill="transparent" data-tip="<b>${MONL[m]}</b>${m === c.minM ? ' · laveste' : ''}<br>Saldo ultimo: ${kr(v)}${isRec(b, m) ? ' ✓ afstemt' : ''}<br>Indtægter: ${kr(c.inc[m])}<br>Udgifter: ${kr(c.exp[m])}${topExp(b, m).map(x => '<br>· ' + esc(x.n) + ' ' + fmt(x.v)).join('')}"/>`;
    });
    s += `<text x="${L + bw * 11 + bw / 2}" y="${y(vals[11]) - 6}" text-anchor="middle" style="fill:var(--ink-2);font-weight:600">${tick(vals[11])}</text>`;
    el.innerHTML = s + '</svg>';
  }
  const el2 = $('#chIE');
  if (el2){
    const W = Math.max(300, el2.clientWidth), H = 230, L = 46, R = 8, T = 10, Bm = 24;
    const hi = niceMax(Math.max(...c.inc, ...c.exp)); const y = v => T + (hi - v) / hi * (H - T - Bm);
    const bw = (W - L - R) / 12, barW = Math.min(14, (bw - 8) / 2);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Indtægter og udgifter pr. måned">`;
    [0, hi / 4, hi / 2, hi * 3 / 4, hi].forEach(t => { s += `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" stroke="var(--grid)"/><text x="${L - 6}" y="${y(t) + 4}" text-anchor="end">${tick(t)}</text>`; });
    const col = (x, v, fill) => { const h = Math.max(1, y(0) - y(v)), r = Math.min(4, h); return `<path d="M${x},${y(0)} v-${h - r} q0,-${r} ${r},-${r} h${barW - 2 * r} q${r},0 ${r},${r} v${h - r} z" fill="${fill}"/>`; };
    for (let m = 0; m < 12; m++){
      const cx = L + bw * m + bw / 2;
      s += col(cx - barW - 1, c.inc[m], 'var(--s1)') + col(cx + 1, c.exp[m], 'var(--s2)');
      s += `<text x="${cx}" y="${H - 6}" text-anchor="middle">${bw < 30 ? MON[m][0] : MON[m]}</text>`;
      s += `<rect x="${L + bw * m}" y="${T}" width="${bw}" height="${H - T - Bm}" fill="transparent" data-tip="<b>${MONL[m]}</b><br>Indtægter: ${kr(c.inc[m])}<br>Udgifter: ${kr(c.exp[m])}<br>Resultat: ${kr(c.inc[m] - c.exp[m])}"/>`;
    }
    el2.innerHTML = s + '</svg>';
  }
}
/* tooltip */
const tipEl = $('#tip');
function hideTip(){ tipEl.classList.remove('on'); }
const onTip = e => {
  const t = e.target.closest?.('[data-tip]');
  if (!t){ hideTip(); return; }
  tipEl.innerHTML = t.getAttribute('data-tip'); tipEl.classList.add('on');
  const w = tipEl.offsetWidth, hgt = tipEl.offsetHeight;
  let x = e.clientX + 14, yy = e.clientY - hgt - 10;
  if (x + w > innerWidth - 8) x = e.clientX - w - 14; if (yy < 8) yy = e.clientY + 16;
  tipEl.style.left = x + 'px'; tipEl.style.top = yy + 'px';
};
document.addEventListener('pointermove', onTip); document.addEventListener('pointerdown', onTip);
document.addEventListener('scroll', hideTip, true);

/* ---------- BUDGET ---------- */
let hideZero = {budget: true, afstem: true}; try { hideZero = Object.assign(hideZero, JSON.parse(store.get('budget.hideZero.v2') || '{}') || {}); } catch (e){}
const isZeroLine = (l, m) => m == null ? !l.amounts.some(v => +v) && !(l.plan && l.plan.some(v => +v)) : !(+l.amounts[m] || 0) && !planOf(l, m);
const keepVisible = l => S.f.q.trim() || S.f.kind === 'zero';
const closedCats = new Set(JSON.parse(store.get('budget.closed') || '[]'));
/* på mobil vises kategorierne foldet med totaler første gang – derefter huskes valget */
function catsInit(b){ if (innerWidth >= 900 || store.get('budget.closedInit')) return; store.set('budget.closedInit', '1'); b.categories.forEach(c => closedCats.add(c.id)); store.set('budget.closed', JSON.stringify([...closedCats])); }
const foldTxt = b => b.categories.some(c => !closedCats.has(c.id)) ? '▾ Fold alle kategorier sammen' : '▸ Fold alle kategorier ud';
function vBudget(){
  const b = B(), c = calc(b), mobile = innerWidth < 900; catsInit(b);
  const extra = `${(a => a && a.months && a.tl.length ? `<button class="btn small" data-act="applyRaise">Få året i 0</button>` : '')(deficitAdvice(b))}
    <button class="btn small" data-act="known" title="Notér kendte prisstigninger til næste år">↗ Priser ${+S.year + 1}${(n => n ? ' (' + n + ')' : '')(allLines(b).filter(({l}) => knownChange(l, +S.year + 1)).length)}</button>`;
  let h = `<h1>Budget ${esc(S.year)}</h1><p class="sub">Ret beløb direkte – alt gemmes automatisk. Tryk på en post for at bruge hurtigudfyld, noter m.m.</p>
  <div class="card"><details class="fold" id="bSet"><summary>Startsaldo ${kr(startOf(b))} <span class="muted" style="font-weight:400;font-size:12.5px">· husstand og afstemt</span></summary><div class="row3" style="margin-top:10px">
    <label class="field">Husstand<input class="inp" data-bf="title" value="${esc(b.title || '')}"></label>
    ${b.startAuto && prevBudget() ? `<div class="field">Startsaldo 1. januar (kr)<div class="inp num" style="display:flex;justify-content:space-between;align-items:center;background:var(--surface-2);padding:4px 4px 4px 10px"><span data-tot="start">${fmt(startOf(b))}</span><button class="btn ghost small" data-act="startManual">Ret selv</button></div><span class="muted" style="font-size:11.5px">Følger automatisk saldo ultimo december ${+S.year - 1}</span></div>`
      : `<label class="field">Startsaldo 1. januar (kr)<input class="inp num" inputmode="decimal" data-bf="startBalance" value="${fmt(b.startBalance)}">${prevBudget() ? `<button class="btn ghost small" data-act="startAuto" style="align-self:flex-start;padding:2px 0">↻ Følg saldo fra ${+S.year - 1}</button>` : ''}</label>`}
    ${(() => { const rr = (b.rec || []).map((x, i) => x ? i : -1).filter(i => i >= 0), last = rr.length ? rr[rr.length - 1] : -1;
      return `<div class="field">Afstemt<div class="inp" style="background:var(--surface-2);display:flex;align-items:center">${last < 0 ? '<span class="muted">Ingen måneder afstemt endnu</span>' : `Til og med ${MONL[last]}${b.reconciled ? ` <span class="muted" style="margin-left:6px">(${esc(b.reconciled)})</span>` : ''}`}</div></div>`; })()}
  </div></details>
  <div class="toolbar" style="margin:12px 0 0">
    <span class="badge ${c.res < -DEFICIT_LIMIT ? 'crit' : 'acc'}">Årets resultat <b class="num" data-tot="res">${(c.res >= 0 ? '+' : '') + kr(c.res)}</b> <span style="font-weight:400">· mål 0</span></span>
    <span class="badge">${(b.rec || []).every(Boolean) || mobile ? 'Saldo ultimo dec.' : 'Forventet saldo ultimo dec.'} <b class="num" data-tot="endBal">${kr(c.endBal)}</b></span>
    <span style="flex:1"></span>
    ${mobile ? `<span class="seg" role="group" aria-label="Visning"><button class="btn small ${store.get('budget.view') !== 'grid' ? 'primary' : ''}" data-act="bview" data-v="list">☰ Liste</button><button class="btn small ${store.get('budget.view') === 'grid' ? 'primary' : ''}" data-act="bview" data-v="grid">▦ Skema</button></span>` : ''}
    <button class="btn small primary" data-act="newPost">+ Ny post</button>
    ${mobile ? '' : extra}
    <details class="menu"><summary class="btn small" aria-label="Flere funktioner">⋯ Mere</summary><div class="menu-pop">${mobile ? extra : ''}
      <button class="btn small" data-act="code">📋 Indsæt kode fra Claude</button>
      <button class="btn small" data-act="addCat">+ Ny kategori</button>
      <button class="btn small" data-act="cleanup">🧹 Ryd op i poster uden beløb</button>
      ${S.dl ? '<button class="btn small" data-act="export">⬇ Download Excel</button>' : ''}
      <button class="btn small" data-act="import">Importér Excel</button>
      <button class="btn small" data-act="backup">Sikkerhedskopi / gendan</button>
      ${window.FBHistory ? '<button class="btn small" data-act="history">🕘 Versionshistorik – fortryd ændringer</button>' : ''}
      <button class="btn small" data-act="themeModal">◐ Lys / mørk visning</button>
    </div></details>
  </div></div>` + draftBanner(b) + syncBanner(b) + riseCard(b) + filterBar(b) + (innerWidth < 900 && store.get('budget.view') === 'grid' ? '' : `<div class="foldall"><button class="btn small ghost" data-act="foldCats">${foldTxt(b)}</button></div>`) + `<div id="flist">${budgetList(b)}</div>`;
  return h;
}
/* samlet årsskema (mobil): alle poster × 12 måneder i én tabel, tryk på en post for at rette den */
function yearSheet(b){
  const c = calc(b), td = (v, cls = '') => `<td class="num ${cls} ${v < 0 ? 'neg' : ''}">${v ? fmt(v) : ''}</td>`;
  let h = `<div class="card" style="padding:0;overflow:hidden"><div class="tscroll ysw"><table class="ys"><thead><tr><th>Post</th>${MON.map((m, i) => `<th class="${isRec(b, i) ? 'rch' : ''}">${m}${isRec(b, i) ? ' ✓' : ''}</th>`).join('')}<th>I alt</th></tr></thead><tbody>`;
  for (const cat of b.categories){
    const lines = cat.lines.filter(l => !hideZero.budget || keepVisible(l) || !isZeroLine(l)); if (!lines.length) continue;
    h += `<tr class="ysc"><td><div class="yn">${esc(cat.name)}</div></td>${c.byCat[cat.id].map(v => td(v)).join('')}${td(sum(c.byCat[cat.id]))}</tr>`;
    h += lines.map(l => `<tr><td><button class="lname yn" data-act="editLine" data-c="${cat.id}" data-l="${l.id}">${esc(l.name)}</button></td>${l.amounts.map(v => td(+v || 0)).join('')}${td(sum(l.amounts), 'b')}</tr>`).join('');
  }
  h += `<tr class="ysc"><td><div class="yn">Indtægter</div></td>${c.inc.map(v => td(v)).join('')}${td(c.incT)}</tr><tr class="ysc"><td><div class="yn">Udgifter</div></td>${c.exp.map(v => td(v)).join('')}${td(sum(c.exp))}</tr>
    <tr class="ysc"><td><div class="yn">Resultat</div></td>${c.inc.map((v, m) => td(v - c.exp[m])).join('')}${td(c.res)}</tr><tr class="ysc"><td><div class="yn">Saldo ultimo</div></td>${c.end.map(v => td(v)).join('')}<td></td></tr>`;
  return h + `</tbody></table></div></div>`;
}
function budgetList(b){
  if (innerWidth < 900 && store.get('budget.view') === 'grid') return yearSheet(b);
  const c = calc(b), mobile = innerWidth < 900, act = filterActive(); let h = '', shown = 0;
  for (const cat of b.categories){
    const lines = cat.lines.filter(l => (!hideZero.budget || keepVisible(l) || !isZeroLine(l)) && matchLine(l, cat)); shown += lines.length;
    if ((act || hideZero.budget) && !lines.length) continue;
    const closed = !act && closedCats.has(cat.id);
    h += `<section class="cat ${closed ? 'closed' : ''}" data-cat="${cat.id}"><div class="card">
      <div class="cathead" data-act="toggleCat" data-c="${cat.id}"><svg class="caret" width="14" height="14" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>
        <h3><span class="cn">${esc(cat.name)}</span> <span class="flag hide-m">${TYPES[cat.type] || ''}</span>${resetsYearly(cat) ? '<span class="flag hide-m" title="Nulstilles ved nyt budgetår – kun faste poster bevares">↺ nyt år</span>' : ''}</h3><span class="tot num" data-tot="c:${cat.id}:t">${kr(sum(c.byCat[cat.id]))}</span>
        <button class="btn ghost small" data-act="editCat" data-c="${cat.id}" aria-label="Redigér kategori">⋯</button></div>
      <div class="catbody">`;
    if (!mobile){
      h += `<div class="tscroll" style="margin:0;padding:0"><table class="g"><thead><tr><th>Post</th>${MON.map((m, i) => `<th class="${isRec(b, i) ? 'rch' : ''}" title="${isRec(b, i) ? 'Afstemt' : ''}">${m}${isRec(b, i) ? ' ✓' : ''}</th>`).join('')}<th>I alt</th><th></th></tr></thead><tbody>`;
      for (const l of lines){
        h += `<tr><td class="nm"><button class="lname" data-act="editLine" data-c="${cat.id}" data-l="${l.id}"><span class="t">${esc(l.name)}</span>${l.oneOff ? '<span class="flag">engang</span>' : ''}${riseFlag(b, l)}${knownChange(l, +S.year + 1) ? '<span class="flag" title="' + esc(knownLabel(l.next)) + '">↗ ' + (+S.year + 1) + '</span>' : ''}${l.ends ? '<span class="flag" title="Kommer ikke med i ' + (+S.year + 1) + '">udgår</span>' : ''}${l.note ? '<span class="flag" title="' + esc(l.note) + '">note</span>' : ''}${((S.docs.lines || {})[l.id] || []).length ? '<span class="flag" title="Dokumenter">📎</span>' : ''}</button></td>
          ${l.amounts.map((v, m) => { const pl = l.plan && l.plan[m] != null && +l.plan[m] !== +v ? l.plan[m] : null; return `<td class="${isRec(b, m) ? 'rcc' : ''}"><input class="cell ${pl != null ? 'dev' : ''}" inputmode="decimal" data-c="${cat.id}" data-l="${l.id}" data-m="${m}" value="${kr0(v)}" aria-label="${esc(l.name)} ${MONL[m]}" ${pl != null ? `title="Budget: ${fmt(pl)} · Faktisk: ${fmt(v)}"` : ''}></td>`; }).join('')}
          <td class="rt num" data-tot="l:${l.id}">${fmt(sum(l.amounts))}</td><td><button class="btn ghost small" data-act="bulk" data-c="${cat.id}" data-l="${l.id}" title="Ret flere måneder på én gang" aria-label="Ret flere måneder for ${esc(l.name)}">⇉</button></td></tr>`;
      }
      h += `<tr class="sum"><td>${esc(cat.name)} i alt${act ? ' <span class="muted" style="font-weight:400">(alle poster)</span>' : ''}</td>${c.byCat[cat.id].map((v, m) => `<td class="num" data-tot="c:${cat.id}:${m}">${fmt(v)}</td>`).join('')}<td class="num" data-tot="c:${cat.id}:t2">${fmt(sum(c.byCat[cat.id]))}</td><td></td></tr>
        </tbody></table></div>`;
    } else {
      for (const l of lines){
        const mx = Math.max(1, ...l.amounts.map(v => Math.abs(+v || 0)));
        const nzc = l.amounts.filter(v => +v).length;
        h += `<button class="lrow" data-act="editLine" data-c="${cat.id}" data-l="${l.id}"><div class="nm"><div>${esc(l.name)}${l.oneOff ? ' <span class="flag">engang</span>' : ''}${(f => f ? ' ' + f : '')(riseFlag(b, l))}${knownChange(l, +S.year + 1) ? ' <span class="flag">↗ ' + (+S.year + 1) + '</span>' : ''}${l.ends ? ' <span class="flag">udgår</span>' : ''}</div>
          <div class="spark">${l.amounts.map(v => +v ? `<i style="height:${Math.max(2, Math.abs(v) / mx * 16)}px"></i>` : '<i class="z"></i>').join('')}</div></div>
          <div class="amt num">${kr(sum(l.amounts))}<small>${(() => { if (nzc < 12) return nzc + ' betaling' + (nzc === 1 ? '' : 'er'); const cnt = {}; l.amounts.forEach(v => cnt[+v] = (cnt[+v] || 0) + 1); const [mv, mc] = Object.entries(cnt).sort((p, q) => q[1] - p[1])[0]; return mc >= 10 ? fmt(+mv) + ' /md' : 'gns. ' + fmt(Math.round(sum(l.amounts) / 12)) + ' /md'; })()}</small></div></button>`;
      }
    }
    h += `<div style="padding:8px 10px"><button class="btn ghost small" data-act="addLine" data-c="${cat.id}">+ Tilføj post</button></div></div></div></section>`;
  }
  if (act && !shown) h += '<div class="card empty" style="padding:30px"><p class="muted" style="margin:0">Ingen poster matcher søgningen.</p></div>';
  return h;
}
function updateTotals(){
  const b = B(), c = calc(b);
  const set = (k, t) => $$(`[data-tot="${k}"]`).forEach(e => e.textContent = t);
  for (const cat of b.categories){
    c.byCat[cat.id].forEach((v, m) => set(`c:${cat.id}:${m}`, fmt(v)));
    set(`c:${cat.id}:t`, kr(sum(c.byCat[cat.id]))); set(`c:${cat.id}:t2`, fmt(sum(c.byCat[cat.id])));
    for (const l of cat.lines) set(`l:${l.id}`, fmt(sum(l.amounts)));
  }
  set('res', (c.res >= 0 ? '+' : '') + kr(c.res)); set('endBal', kr(c.endBal));
}
const findCat = id => B().categories.find(c => c.id === id);
const findLine = (cid, lid) => findCat(cid)?.lines.find(l => l.id === lid);
document.addEventListener('input', e => {
  const t = e.target;
  if (t.classList.contains('cell')){
    const l = findLine(t.dataset.c, t.dataset.l); if (!l) return;
    const m = +t.dataset.m; if (isRec(B(), m)) keepPlan(l, m);
    l.amounts[m] = parseKr(t.value); updateTotals(); saveYear();
  } else if (t.dataset.flt){
    S.f[t.dataset.flt] = t.dataset.flt === 'm' ? +t.value : t.value;
    if (t.dataset.flt === 'kind'){ render(); return; }
    clearTimeout(window.__ft); window.__ft = setTimeout(refreshList, t.dataset.flt === 'q' ? 150 : 0);
  } else if (t.dataset.rcl){
    const b = B(), m = curRecMonth(b), cat = findCat(t.dataset.c), l = findLine(t.dataset.c, t.dataset.rcl); if (!l) return;
    keepPlan(l, m); l.amounts[m] = parseKr(t.value);
    const d = (+l.amounts[m] || 0) - planOf(l, m); $(`[data-dv="${l.id}"]`).innerHTML = devTxt(d, cat.type); t.closest('tr').classList.toggle('changed', !!d);
    $('#recSum').innerHTML = recSummary(b, m); if ($('#recTop')) $('#recTop').innerHTML = recTop(b, m); saveYear();
  } else if (t.id === 'bankNotes'){
    S.hh.bankNotes = t.value; saveHH();
  } else if (t.dataset.bank !== undefined){
    const b = B(), m = +t.dataset.bank; b.bank = b.bank || {}; if (t.value.trim() === '') delete b.bank[m]; else b.bank[m] = parseKr(t.value);
    clearTimeout(window.__bk); window.__bk = setTimeout(() => { const a = document.activeElement, pos = a && a.dataset.bank !== undefined ? a.selectionStart : null; $('#recSum').innerHTML = recSummary(b, m); if ($('#recTop')) $('#recTop').innerHTML = recTop(b, m); if (pos != null){ const n = $(`[data-bank="${m}"]`); n.focus(); try { n.setSelectionRange(pos, pos); } catch(e){} } }, 600); saveYear();
  } else if (t.dataset.bf){
    const b = B(); b[t.dataset.bf] = t.dataset.bf === 'startBalance' ? parseNum(t.value) : t.value;
    if (t.dataset.bf === 'startBalance') updateTotals(); if (t.dataset.bf === 'title') $('#hh').textContent = t.value; saveYear();
  } else if (t.dataset.hh){
    S.hh[t.dataset.hh] = t.type === 'checkbox' ? t.checked : t.value; saveHH(); refreshGen();
  } else if (t.dataset.qsel !== undefined){ S.qsel = new Set($$('[data-qsel]').filter(i => i.checked).map(i => i.dataset.qsel)); refreshGen(); }
  else if (t.dataset.svr){ const it = svItem(t.dataset.svr); it.realized = parseNum(t.value); saveSv(); updateSvSummary(); }
});
document.addEventListener('focusin', e => { if (e.target.classList?.contains('cell') || e.target.dataset?.rcl) setTimeout(() => e.target.select(), 0); });
document.addEventListener('focusout', e => {
  const t = e.target;
  if (t.classList?.contains('cell') || t.dataset?.rcl) t.value = kr0(parseNum(t.value));
  if (t.dataset?.bf === 'startBalance') t.value = fmt(parseNum(t.value));
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#modal').classList.contains('hidden')) closeModal();
  const t = e.target;
  if (t.dataset?.rcl && e.key === 'Enter'){ e.preventDefault(); const all = $$('[data-rcl]'); const nx = all[all.indexOf(t) + 1]; nx ? nx.focus() : t.blur(); return; }
  if (t.classList?.contains('cell') && (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp')){
    e.preventDefault();
    const cells = $$(`.cell[data-m="${t.dataset.m}"]`); const i = cells.indexOf(t);
    const nx = cells[i + (e.key === 'ArrowUp' ? -1 : 1)]; if (nx) nx.focus();
  }
});

/* line editor */
/* Konverterer gamle prisændringer (noter som "Pr. 1/1 2027: 477,-" og nye priser i forsikringsdetaljer) til kendte ændringer */
const NOTE_PRICE_RE = /(?:pr\.?|fra|per)\s*(?:(\d{1,2})\s*[\/.]\s*(\d{1,2})\s*[\/.]?\s*)?(\d{4})\s*:?\s*(?:kr\.?\s*)?(\d[\d.]*(?:,\d+)?)(?:\s*,-|\s*kr\.?)?/i;
let migSig = '';
/* ---------- AUTOMATISK UDKAST TIL NÆSTE ÅR ---------- */
function autoDraft(){
  const now = new Date(), Y = now.getFullYear(), ny = String(Y + 1); if (now.getMonth() < 9) return;
  if (!S.loaded.hh || !S.years[String(Y)] || S.years[ny] || (S.hh.draftSkip || []).includes(+ny)) return;
  if (window.STANDALONE && window.FBSyncReady && !window.FBSyncReady()) return;
  const {nb} = buildNextYear(S.years[String(Y)], {latest: true, resetOneOff: true, index: 0, indexVar: false, carry: true, raise: true, avgVar: true});
  nb.draft = {created: todayStr()}; S.years[ny] = nb; saveYear(ny);
  toast(`Udkast til budget ${ny} er lavet – gennemse det under ${ny}`); softRender();
}
function saldoCheck(nb){
  if (!nb) return null; const c = calc(nb), buf = bufferAmt(), cr = creditAmt(), tl = incTransfers(nb), persons = Math.max(1, tl.length), need = floorAmt() - c.min;
  if (need <= 0) return {ok: true, min: c.min, minM: c.minM, buf, cr};
  return {ok: false, min: c.min, minM: c.minM, buf, cr, need, persons, tl, per: Math.ceil(need / (c.minM + 1) / persons / 50) * 50};
}
function saldoCheckHtml(b){
  const sc = saldoCheck(b); if (!sc) return '';
  if (sc.ok) return `<div class="st-good" style="font-size:13.5px;flex-basis:100%">✓ Laveste saldo i ${esc(b.year)}: <b>${kr(sc.min)}</b> i ${MONL[sc.minM]} – ${sc.cr ? (sc.min < 0 ? 'inden for kassekreditten (' + freeTxt(sc.min) + ')' : 'kommer ikke i minus') : 'bufferen på ' + kr(sc.buf) + ' holder'}.</div>`;
  const who = sc.tl.map(l => esc(l.name.replace(/^overf(ø|oe)rt fra\s*/i, ''))).join(' og ');
  return `<div style="font-size:13.5px;flex-basis:100%;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:240px">⚠ Laveste saldo i ${esc(b.year)}: <b class="${sc.min < floorAmt() ? 'st-crit' : ''}">${kr(sc.min)}</b> i ${MONL[sc.minM]} – ${sc.cr ? 'kun ' + freeTxt(sc.min) + ' (I vil have ' + kr(sc.buf) + ' luft)' : 'under bufferen på ' + kr(sc.buf)}. ${sc.tl.length ? `Hæv overførslen med <b>${kr(sc.per)} pr. person</b>${who ? ' (' + who + ')' : ''} i ${sc.minM ? 'januar–' + MONL[sc.minM] : 'januar'}, så holder bufferen hele året. Det giver ${kr(sc.per * sc.persons * (sc.minM + 1))} mere på budgetkontoen.` : ''}</span>${sc.tl.length ? `<button class="btn small" data-act="saldoRaise" data-y="${esc(b.year)}">Læg forhøjelsen ind</button>` : ''}</div>`;
}
function draftBanner(b){
  if (!b || !b.draft) return '';
  return `<div class="banner warn" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:240px">📝 <b>Udkast</b> – lavet automatisk ${dkDate(b.draft.created)} ud fra ${+b.year - 1}. Det opdateres stadig, når du retter i ${+b.year - 1}. Gennemse posterne, og godkend når det passer.</span>
    <button class="btn small primary" data-act="draftOk">Godkend</button><button class="btn small" data-act="draftRedo">Lav om</button><button class="btn small ghost danger" data-act="draftDel">Slet udkast</button>${saldoCheckHtml(b)}</div>`;
}
/* ---------- FORHØJEDE POSTER I FORHOLD TIL ÅRET FØR ---------- */
function riseList(b){
  const pb = b && S.years[String(+b.year - 1)]; if (!pb) return [];
  const out = [], tot = a => sum(a.map(v => +v || 0));
  for (const c of b.categories) for (const l of c.lines){
    if (l.oneOff) continue;
    const hit = findLineIn(pb, l.id), pl = hit && !hit.l.oneOff ? hit.l : null;
    const nt = tot(l.amounts), ot = pl ? tot(pl.amounts) : 0, dy = nt - ot; if (!nt && !ot) continue;
    const ns = detectSchedule(l.amounts), os = pl ? detectSchedule(pl.amounts) : {f: 1, s: 0, amt: 0, n: 0};
    /* Typisk beløb pr. betaling (det der betales i de fleste måneder) – enkelte afvigende betalinger tæller ikke */
    const typ = a => { const nz = a.map(v => +v || 0).filter(v => v); return nz.length ? mode(nz) : 0; }, nm = typ(l.amounts), om = pl ? typ(pl.amounts) : 0;
    const vr = isVarLine(l) || (pl && isVarLine(pl)), x = {c, l, pl, ns, os, nm, om, nt, ot, dy, var: vr, isNew: !pl};
    if (c.type === 'income'){ if (pl && dy < -Math.max(1, ot * 0.005)) out.push(Object.assign(x, {inc: true})); continue; }
    if (!pl){ if (nt > 0) out.push(x); continue; }
    if (vr){ if (dy > Math.max(50, ot * 0.03)) out.push(x); continue; }
    if (nm - om > Math.max(1, om * 0.005) || (ns.n > os.n && dy > Math.max(1, ot * 0.005))) out.push(x);
  }
  return out.sort((a, b2) => (a.inc ? 1 : 0) - (b2.inc ? 1 : 0) || Math.abs(b2.dy) - Math.abs(a.dy));
}
function riseFlag(b, l){
  const x = riseList(b).find(r => r.l === l); if (!x) return '';
  const py = +b.year - 1, t = x.inc ? `Lavere end ${py}: ${fmt(x.ot)} → ${fmt(x.nt)} kr i alt` : x.isNew ? `Ny post i ${b.year}` : x.var || x.nm === x.om ? `${py}: ${fmt(x.ot)} kr i alt → ${b.year}: ${fmt(x.nt)} kr` : `${py}: ${fmt(x.om)} → ${b.year}: ${fmt(x.nm)} kr pr. betaling`;
  return `<span class="flag ${x.inc ? 'dn' : 'up'}" title="${esc(t)}">${x.inc ? '▼' : '▲'} ${x.isNew ? 'ny' : (x.inc ? '−' : '+') + fmt(Math.abs(x.var || x.inc || x.nm <= x.om ? x.dy : x.nm - x.om)) + (x.var || x.inc || x.nm <= x.om ? '/år' : '')}</span>`;
}
function riseCard(b){
  const list = riseList(b); if (!list.length) return '';
  const py = +b.year - 1, up = list.filter(x => !x.inc), dn = list.filter(x => x.inc), sal = up.filter(x => viaSalary(x.l) || (x.pl && viaSalary(x.pl))), salOpen = sal.filter(x => { const ch = transferChanges(b, x.l); return !ch.length || !ch.every(cc => (S.hh.trDone || {})[trKey(b.year, x.l.id, cc.m)]); });
  const totUp = sum(up.map(x => x.dy)), totDn = sum(dn.map(x => -x.dy)), c = calc(b);
  const what = x => x.isNew ? `Ny post: ${fmt(x.ns.amt)} kr ${schedLabel(x.ns)}` : x.var || x.inc ? `${fmt(x.ot)} → <b>${fmt(x.nt)} kr</b> i alt (${py} → ${b.year})` : x.nm === x.om ? `${fmt(x.nm)} kr pr. betaling, men ${x.ns.n} betalinger mod ${x.os.n} i ${py} · ${schedLabel(x.ns)}` : x.nm < x.om && x.ns.n > x.os.n ? `${fmt(x.om)} → <b>${fmt(x.nm)} kr</b> pr. betaling, men ${x.ns.n} betalinger mod ${x.os.n} i ${py} · ${schedLabel(x.ns)}` : `${fmt(x.om)} → <b>${fmt(x.nm)} kr</b> pr. betaling · ${schedLabel(x.ns)}`;
  const row = x => `<div class="idea" style="padding:8px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:170px"><b>${esc(x.l.name)}</b> <span class="muted" style="font-size:12.5px">· ${esc(x.c.name)}</span>${sal.includes(x) ? ' <span class="flag up">↔ lønkonto</span>' : ''}<div style="font-size:13.5px">${what(x)}</div></span><span style="display:flex;gap:6px;align-items:center;margin-left:auto"><span class="num ${x.inc ? 'st-crit' : ''}" style="font-weight:600;white-space:nowrap">${x.inc ? '−' : '+'}${fmt(Math.abs(x.dy))} kr/år</span><button class="btn small ghost" data-act="editLine" data-c="${x.c.id}" data-l="${x.l.id}">Ret</button></span></div>`;
  return `<div class="card rise"><h2 class="hide-m">Forhøjet i ${esc(b.year)} <span class="hint">i forhold til ${py}</span></h2>
    ${mFold('rise' + b.year, `Forhøjet i ${esc(b.year)} <span class="muted" style="font-weight:400">+${kr(totUp)}/år</span>${salOpen.length ? ' <span class="badge warn stb">⚠ overførsel</span>' : ''}`, `<p style="margin:0 0 6px">${up.length} post${up.length === 1 ? '' : 'er'} stiger med i alt <b>${kr(totUp)}/år</b> (ca. ${kr(totUp / 12)}/md)${dn.length ? `, og ${dn.length} indtægt${dn.length === 1 ? '' : 'er'} falder med ${kr(totDn)}/år` : ''}.</p>
    ${salOpen.length ? `<div class="banner warn">↔ <b>Ret den faste overførsel til lønkontoen</b> for ${salOpen.map(x => `${esc(x.l.name)} (${x.isNew || x.var || x.nm === x.om ? fmt(x.nt) + ' kr i alt' : fmt(x.om) + ' → ' + fmt(x.nm) + ' kr ' + schedLabel(x.ns)})`).join(', ')} – ${salOpen.length > 1 ? 'de' : 'den'} trækkes fra lønkontoen og betales tilbage fra budgetkontoen.</div>` : ''}
    <p class="muted" style="font-size:13px;margin:6px 0">${c.res < -DEFICIT_LIMIT ? `Med de nuværende overførsler giver ${esc(b.year)} et resultat på <b>${kr(c.res)}</b> (målet er 0). Tryk på “Få året i 0”${isMob() ? ' under ⋯ Mere' : ''} for at hæve overførslen.` : `Med de nuværende overførsler giver ${esc(b.year)} et resultat på ${c.res >= 0 ? '+' : ''}${kr(c.res)} (mål 0 ± ${fmt(DEFICIT_LIMIT)}), så de faste overførsler fra lønkonto til budgetkonto kan blive som de er.`}</p>
    <details class="fold" ${b.draft ? 'open' : ''}><summary>Vis de ${list.length} poster</summary>${list.map(row).join('')}</details>`, b.draft)}</div>`;
}

/* ---------- PRISÆNDRINGER FUNDET I MAILS / KODER ---------- */
function applyPrice(f){
  const Y = +f.year, from = Math.min(12, Math.max(1, +f.from || 1));
  const tryYear = (yy, fn) => { const bb = S.years[String(yy)]; if (!bb) return null; const hit = findLineIn(bb, f.lineId) || (f.lineName ? allLines(bb).find(x => norm(x.l.name) === norm(f.lineName)) : null); return hit ? fn(bb, hit) : null; };
  if (f.kind === 'months' && Array.isArray(f.vals)) // et beløb pr. måned (fx el efter sidste års forbrug)
    return tryYear(Y, (bb, hit) => { let n = 0; for (let m = from - 1; m < 12; m++){ if (isRec(bb, m) || f.vals[m] == null) continue; if (setPlan(bb, hit.l, m, whole(f.vals[m]))) n++; }
      saveYear(String(Y)); return n ? `${hit.l.name}: nye månedsbeløb i ${Y} (${n} mdr.)` : `${hit.l.name}: passede allerede`; });
  if (S.years[String(Y)]){ const r = tryYear(Y, () => true); if (r) return applyAmt(f, Y, from, tryYear); } // året findes: ret det direkte
  const nextRes = tryYear(Y - 1, (bb, hit) => { hit.l.next = f.kind === 'pct' ? {year: Y, kind: 'pct', val: +f.val, from} : {year: Y, kind: 'amt', val: +f.val, from}; saveYear(String(Y - 1)); return `${hit.l.name}: ${knownLabel(hit.l.next).replace('Kendt ændring: ', '')} i ${Y}`; });
  if (nextRes) return nextRes;
  return applyAmt(f, Y, from, tryYear);
}
function applyAmt(f, Y, from, tryYear){
  return tryYear(Y, (bb, hit) => { const sc = detectSchedule(hit.l.amounts); let n = 0;
    for (let m = from - 1; m < 12; m++){ if (isRec(bb, m)) continue; if (sc.f === 1 || planOf(hit.l, m)){ const old = planOf(hit.l, m), nv = f.kind === 'pct' ? Math.round((old || sc.amt) * (1 + f.val / 100)) : +f.val; if (setPlan(bb, hit.l, m, nv)) n++; } }
    saveYear(String(Y)); return n ? `${hit.l.name}: ${f.kind === 'pct' ? '+' + f.val + ' %' : fmt(f.val) + ' kr'} fra ${MONL[from - 1]} ${Y} (${n} mdr.)` : `${hit.l.name}: passede allerede`; });
}
const openFinds = () => Object.entries((S.finds || {}).items || {}).filter(([, f]) => !f.status || f.status === 'ny');
/* er posten rettet, siden forslaget blev lavet? Så skal det kunne ses, før man godkender */
function findNow(f){ const bb = S.years[String(f.year)], hit = bb && (findLineIn(bb, f.lineId) || allLines(bb).find(x => f.lineName && norm(x.l.name) === norm(f.lineName))); if (!hit || f.kind !== 'amt' || !+f.old) return '';
  const from = Math.min(12, Math.max(1, +f.from || 1)) - 1, v = hit.l.amounts.map((_, m) => planOf(hit.l, m)).slice(from).find(x => x); return v && Math.abs(v - f.old) > 1 && Math.abs(v - f.val) > 1 ? v : ''; }
function findsModal(){
  const list = openFinds(); if (!list.length){ toast('Ingen nye prisændringer'); return; }
  openModal(`<h2>Forslag til budgettet</h2><p class="muted" style="margin:0 0 10px">Claude har fundet disse i jeres mails, bankens betalinger eller ved gennemgang af budgettet. Intet ændres, før I godkender. Godkendte ændringer lægges ind i budgettet${S.years[String(new Date().getFullYear() + 1)] ? '' : ' og bruges, når næste års budget laves'}.</p>
    ${list.map(([id, f]) => `<div class="idea" style="padding:10px 0;display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:240px"><b>${esc(f.lineName || f.lineId)}</b>: ${f.kind === 'months' ? `${f.vals.map((v, i) => `${MON[i]} ${fmt(v)}`).join(' · ')} kr` : f.kind === 'pct' ? '+' + String(f.val).replace('.', ',') + ' %' : fmt(f.val) + ' kr pr. betaling'}${f.kind === 'months' ? ` i ${f.year}` : ` fra ${MONL[(+f.from || 1) - 1]} ${f.year}`}${f.old ? ` <span class="muted">(før ${fmt(f.old)} kr)</span>` : ''}${findNow(f) ? `<div class="st-warn" style="font-size:12.5px">⚠ Beløbet er ændret siden: der står ${fmt(findNow(f))} kr nu</div>` : ''}
      <div class="muted" style="font-size:12.5px">${esc(f.source || '')}${f.date ? ' · ' + esc(f.date) : ''}${f.note ? ' · ' + esc(f.note) : ''}</div></div>
      <span style="display:flex;gap:6px"><button class="btn small primary" data-act="fdOk" data-id="${esc(id)}">Godkend</button><button class="btn small ghost" data-act="fdNo" data-id="${esc(id)}">Ignorér</button></span></div>`).join('')}
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Luk</button><button class="btn primary" data-act="fdAll">Godkend alle</button></div>`, () => {
    const done = (id, st, res) => { S.finds.items[id] = Object.assign({}, S.finds.items[id], {status: st, handled: todayStr()}); saveFinds(); if (res) toast(res); };
    MODAL_ACTS = {
      fdOk(t){ const f = S.finds.items[t.dataset.id], r = applyPrice(f); done(t.dataset.id, r ? 'godkendt' : 'ny', r || 'Posten blev ikke fundet i budgettet'); closeModal(); render(); if (openFinds().length) findsModal(); },
      fdNo(t){ done(t.dataset.id, 'ignoreret'); closeModal(); render(); if (openFinds().length) findsModal(); },
      fdAll(){ const all = openFinds(); confirmModal(`Godkend alle ${all.length} forslag på én gang? Beløbene ændres i budgettet for: ${all.map(([, f]) => esc(f.lineName || f.lineId)).join(', ')}.`, 'Godkend alle', () => { const res = []; openFinds().forEach(([id, f]) => { const r = applyPrice(f); if (r){ res.push(r); done(id, 'godkendt'); } }); closeModal(); render(); toast(res.length ? res.length + ' ændring' + (res.length > 1 ? 'er' : '') + ' lagt ind' : 'Ingen poster fundet'); }); }
    };
  });
}
function parseCodes(text){
  const out = [], num = v => v == null || v === '-' || v === '' ? null : parseNum(v);
  for (const raw of String(text).split(/\n+/)){ const t = raw.trim(); if (!t) continue; const g = re => { const m = t.match(re); return m ? m[1] : null; };
    if (/^CLEVER\b/i.test(t)){ const k = g(/(\d{4}-\d{2})/); if (!k) continue; const d = {sub: num(g(/sub=([-\d.,]*)/)), tillaeg: num(g(/til=([-\d.,]*)/)) || 0, total: num(g(/tot=([-\d.,]*)/)), home: num(g(/home=([-\d.,]*)/)), homeKr: num(g(/\bkr=([-\d.,]*)/))};
      const el = num(g(/\bel=([-\d.,]*)/)); if (el) Object.assign(d, {elKwh: el, elPrice: num(g(/pris=([-\d.,]*)/)), elBill: num(g(/regning=([-\d.,]*)/)), elSub: num(g(/elabo=([-\d.,]*)/))});
      if (d.home != null) out.push({type: 'clever', k, d, label: `Opladning ${ymNice(k)}: ${fmt(d.home)} kWh hjemme${d.elKwh ? ', elregning ' + kr(d.elBill || 0) : ''}`}); }
    else if (/^POST\b/i.test(t)){ const id = g(/id=(\S+)/), fk = g(/forklaret=(\d)/), nm = g(/navn="([^"]+)"/); if (id && fk === '1') out.push({type: 'post', id, nm, fk, label: `${nm || id}: prisændring forklaret`}); }
    else if (/^PRIS\b/i.test(t)){ const id = g(/id=(\S+)/), y = g(/(?:år|aar)=(\d{4})/), amt = g(/beløb=([-\d.,]+)/), pct = g(/pct=([-\d.,]+)/), fr = g(/fra=(\d{1,2})/), nm = g(/navn="([^"]+)"/);
      if (!id || !y || (amt == null && pct == null)) continue; out.push({type: 'pris', f: {lineId: id, lineName: nm || '', year: +y, kind: pct != null ? 'pct' : 'amt', val: num(pct != null ? pct : amt), from: +fr || 1}, label: `${nm || id}: ${pct != null ? '+' + pct + ' %' : amt + ' kr'} fra ${MONL[(+fr || 1) - 1]} ${y}`}); } }
  return out;
}
function codeModal(){
  openModal(`<h2>Indsæt kode fra Claude</h2><p class="muted" style="margin:0 0 10px">Kopiér koden fra Claudes besked (linjer der starter med CLEVER eller PRIS) og sæt den ind her.</p>
    <textarea class="inp" id="cdTxt" rows="5" placeholder="CLEVER 2026-11 sub=849 …&#10;PRIS id=internet-fastspeed år=2027 beløb=799 fra=1 navn=&quot;Internet (Fastspeed)&quot;"></textarea>
    <div id="cdPrev" class="muted" style="margin-top:8px;font-size:13.5px"></div>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="cdGo">Læg ind</button></div>`, sheet => {
    const prev = () => { const L = parseCodes($('#cdTxt').value); $('#cdPrev').innerHTML = L.length ? L.map(x => '✓ ' + esc(x.label)).join('<br>') : 'Ingen gyldige linjer endnu.'; };
    $('#cdTxt').addEventListener('input', prev);
    MODAL_ACTS = { cdGo(){ const L = parseCodes($('#cdTxt').value); if (!L.length){ toast('Ingen gyldige linjer'); return; } const res = [];
      L.forEach(x => { if (x.type === 'post'){ let n = 0; Object.keys(S.years).filter(y => +y >= +S.year - 0).forEach(y => { const hit = findLineIn(S.years[y], x.id) || (x.nm ? allLines(S.years[y]).find(z => norm(z.l.name) === norm(x.nm)) : null); if (!hit) return; delete hit.l.account; if (x.fk === '1') hit.l.riseOk = info(hit.l).last; saveYear(y); n++; }); res.push(n ? x.label : (x.nm || x.id) + ': posten blev ikke fundet'); return; }
        if (x.type === 'clever'){ S.chg = Object.assign({months: {}}, S.chg); S.chg.months = Object.assign({}, S.chg.months, {[x.k]: x.d}); saveChg(); res.push(x.label); }
        else { const r = applyPrice(x.f); res.push(r || (x.f.lineName || x.f.lineId) + ': posten blev ikke fundet');
          const fid = Object.entries((S.finds || {}).items || {}).find(([, f]) => f.lineId === x.f.lineId && +f.year === +x.f.year && (!f.status || f.status === 'ny')); if (fid && r){ S.finds.items[fid[0]].status = 'godkendt'; saveFinds(); } } });
      closeModal(); render(); toast(res.length + ' linje' + (res.length > 1 ? 'r' : '') + ' lagt ind'); } };
  });
}
function applyPendingNext(){
  const a = S.chg && S.chg.applyNext; if (!a || !S.years[a.year]) return;
  const hit = findLineIn(S.years[a.year], a.id) || allLines(S.years[a.year], l => /clever/i.test(l.name)).map(x => ({l: x.l}))[0];
  if (hit && !hit.l.next){ hit.l.next = Object.assign({}, a.next); saveYear(a.year); toast(`${hit.l.name}: ${fmt(a.next.val)} kr/md i ${a.next.year} er noteret`); }
  S.chg = Object.assign({}, S.chg); delete S.chg.applyNext; saveChg(); softRender();
}
function migrateKnown(){
  applyPendingNext(); try { autoDraft(); } catch (e){}
  const ys = Object.keys(S.years); if (!ys.length) return;
  const sig = ys.map(y => y + ':' + JSON.stringify(S.years[y]).length).join('|') + '|' + JSON.stringify(S.ins || {}).length; if (sig === migSig) return; migSig = sig;
  const changedYears = new Set(); let insCh = false, n = 0;
  for (const y of ys){ const b = S.years[y], ny = +y + 1;
    for (const {l} of allLines(b)){
      const mt = String(l.note || '').match(NOTE_PRICE_RE);
      if (mt && +mt[3] === ny){
        if (!l.next) { l.next = {year: ny, kind: 'amt', val: parseNum(mt[4]), from: mt[2] ? Math.min(12, Math.max(1, +mt[2])) : 1}; n++; }
        const rest = l.note.replace(mt[0], '').replace(/^[\s,.;:–-]+|[\s,.;:–-]+$/g, '').trim(); rest ? l.note = rest : delete l.note; changedYears.add(y);
      }
      const m = (S.ins.lines || {})[l.id];
      if (m && m.nextPrice && +m.nextYear === ny && S.years[String(ny - 1)] === b){
        if (!l.next) { l.next = {year: ny, kind: 'amt', val: +m.nextPrice, from: 1}; n++; changedYears.add(y); }
        m.nextPrice = null; m.nextYear = null; insCh = true;
      }
    }
  }
  changedYears.forEach(y => saveYear(y)); if (insCh) saveIns();
  if (changedYears.size || insCh){ migSig = ''; if (n) toast(`${n} prisændring${n > 1 ? 'er' : ''} fra noter er flyttet til “Kendte prisændringer”`); softRender(); }
}
/* ---------- SLUTDATOER ---------- */
const ymParse = s => { const [y, m] = String(s || '').split('-').map(Number); return y ? {y, m: (m || 12) - 1} : null; };
const ymStr = (y, m) => y + '-' + String(m + 1).padStart(2, '0');
const ymLabel = s => { const p = ymParse(s); return p ? MONL[p.m] + ' ' + p.y : ''; };
const MON_RX = '(januar|februar|marts|april|maj|juni|juli|august|september|oktober|november|december)';
function noteEnd(l){
  const t = String(l.note || '').toLowerCase();
  let m = t.match(new RegExp('sidste (?:gang|betaling)\\D*?' + MON_RX + '\\s+(\\d{4})'));
  if (m) return ymStr(+m[2], MONL.indexOf(m[1]));
  m = t.match(new RegExp(MON_RX + '\\s+\\d{4}\\s*[-–]\\s*' + MON_RX + '\\s+(\\d{4})'));
  if (m) return ymStr(+m[3], MONL.indexOf(m[2]));
  return null;
}
const monthlyEq = l => { const sc = detectSchedule(l.amounts); return sc.n ? sc.amt / sc.f : 0; };
const afterEnd = (l, y, m) => { const e = ymParse(l.endDate); return !!e && (+y > e.y || (+y === e.y && m > e.m)); };
function propagateEnd(l){
  for (const y of Object.keys(S.years).filter(y => +y > +S.year)){ const yb = S.years[y], hit = findLineIn(yb, l.id); if (!hit) continue;
    if (l.endDate) hit.l.endDate = l.endDate; else delete hit.l.endDate; if (l.freedTo) hit.l.freedTo = l.freedTo; else delete hit.l.freedTo;
    const e = ymParse(l.endDate);
    if (e && e.y < +y && !hit.l.amounts.some((v, m) => +v && isRec(yb, m))){ hit.c.lines = hit.c.lines.filter(x => x.id !== l.id); if (yb.linked) yb.removed = (yb.removed || []).concat(l.id); }
    else if (e) applyEndToYear(yb, hit.l);
    saveYear(y); }
}
function applyEndToYear(b, l){ let n = 0; for (let m = 0; m < 12; m++) if (afterEnd(l, b.year, m) && +l.amounts[m] && !isRec(b, m)){ l.amounts[m] = 0; n++; } return n; }
function endingItems(b){
  const now = new Date(), out = [];
  for (const {l, c} of allLines(b)){
    if (l.endDate){ const e = ymParse(l.endDate); if (e.y >= now.getFullYear() - (+b.year < now.getFullYear() ? 1 : 0) && e.y <= +b.year + 3) out.push({l, c, e, set: true}); continue; }
    const ne = noteEnd(l); if (ne && ymParse(ne).y >= +b.year && sum(l.amounts)) out.push({l, c, e: ymParse(ne), set: false, ne});
  }
  return out.sort((a, b2) => a.e.y - b2.e.y || a.e.m - b2.e.m);
}
function endingSoon(b){ const now = new Date(), t0 = now.getFullYear() * 12 + now.getMonth();
  return b ? endingItems(b).filter(x => { const d = x.e.y * 12 + x.e.m - t0; return d >= 0 && d <= 4 && (!x.set || !x.l.freedTo); }) : []; }
function endingCard(b){
  const items = endingItems(b); if (!items.length) return '';
  const soon = endingSoon(b).length, allPlan = items.every(x => x.set && x.l.freedTo);
  const sav = allLines(b, (l, c) => c.type === 'savings'), tl = incTransfers(b);
  return `<div class="card" id="endCard"><h2>Lån og poster der slutter ${soon ? stBadge(soon, 'mangler plan') : allPlan ? stBadge(0, '', 'Plan lagt') : ''}<span class="hint">frigjorte penge</span></h2>${items.map(({l, c, e, set, ne}) => {
    const amt = Math.round(monthlyEq(l)), nm = e.m === 11 ? {y: e.y + 1, m: 0} : {y: e.y, m: e.m + 1};
    return `<div class="idea" style="padding:10px 0;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px"><b>${esc(l.name)}</b> <span class="muted" style="font-size:13px">· ${esc(c.name)}</span>
      <div style="font-size:14px">${set ? 'Sidste betaling' : 'Noten siger sidste betaling'} <b>${MONL[e.m]} ${e.y}</b>${amt ? ` → frigør ca. <b>${kr(amt)}/md</b> fra ${MONL[nm.m]} ${nm.y}` : ''}</div></div>
      ${set ? `<label class="field" style="min-width:220px;margin:0">Pengene skal bruges til<select class="inp" data-freed="${l.id}"><option value="">Ingen plan – bliver overskud</option>${sav.map(({l: s2}) => `<option value="save:${s2.id}" ${l.freedTo === 'save:' + s2.id ? 'selected' : ''}>→ ${esc(s2.name)}</option>`).join('')}${tl.length ? `<option value="lower" ${l.freedTo === 'lower' ? 'selected' : ''}>Lavere overførsel (${kr(amt / tl.length)} pr. person)</option>` : ''}</select></label>`
        : `<button class="btn small primary" data-act="useNoteEnd" data-l="${l.id}" data-v="${ne}">Brug som slutdato</button>`}
      <button class="btn small ghost" data-act="editLine" data-c="${c.id}" data-l="${l.id}">Ret</button></div>`; }).join('')}
    <p class="muted" style="font-size:12.5px;margin:6px 0 0">Planen bruges automatisk i budgettet for året, hvor betalingen slutter, og året efter.</p></div>`;
}

/* ---------- BØRN ---------- */
function childLineFor(b, name){ const n = norm(name); return allLines(b, (l, c) => c.type === 'income' && /b(ø|oe)rne|unge|ydelse/i.test(l.name) && norm(l.name).includes(n))[0] || null; }
function childNames(b){ const set = (S.hh.children || []).map(k => k.name); allLines(b, (l, c) => c.type === 'income').forEach(({l}) => { const m = !l.oneOff && l.name.match(/^b(?:ø|oe)rne(?:penge|ydelse)\s+([a-zæøå][^0-9]*)$/i); if (m && !set.some(x => norm(x) === norm(m[1].trim()))) set.push(m[1].trim()); }); return set; }
function childEvents(b){
  const out = [], y0 = new Date().getFullYear();
  for (const k of (S.hh.children || [])){ const p = ymParse(k.born); if (!p) continue;
    for (let y = Math.max(y0, +b.year); y <= +b.year + 2; y++){ const age = y - p.y, bm = k.born.includes('-') ? p.m : null;
      const ev = age === 15 ? 'unge' : age === 18 ? 'stop' : age === 3 || age === 7 ? 'gruppe' : null; if (ev) out.push({k, y, age, bm, ev, hit: childLineFor(b, k.name)}); } }
  return out;
}
function childCard(b){
  const names = childNames(b); if (!names.length) return '';
  const kids = (S.hh.children || []).filter(k => ymParse(k.born));
  if (!kids.length) return `<div class="card"><h2>Børn og ydelser</h2><p style="margin:0 0 10px">Skriv børnenes fødselsår, så minder appen jer om, når børne- og ungeydelsen ændrer sig, og hvornår efterskoleopsparingen skal være klar.</p><button class="btn small primary" data-act="children">Tilføj fødselsår</button></div>`;
  const ev = childEvents(b), sv = allLines(b, (l, c) => c.type === 'savings' && /efterskole/i.test(l.name))[0], ny = +S.year + 1;
  const evH = ev.map(x => { const when = x.bm != null ? MONL[x.bm] + ' ' + x.y : x.y;
    const txt = x.ev === 'unge' ? `fylder 15 (${when}). Børneydelsen bliver til <b>ungeydelse</b>, som udbetales hver måned – med et lavere beløb.` : x.ev === 'stop' ? `fylder 18 (${when}). Ungeydelsen stopper.` : `fylder ${x.age} (${when}) og skifter aldersgruppe, så børneydelsen falder.`;
    const btn = !x.hit ? '' : x.ev === 'stop' ? `<button class="btn small" data-act="childEnd" data-l="${x.hit.l.id}" data-v="${ymStr(x.y, Math.max(0, (x.bm ?? 0) - 1))}">Sæt slutdato</button>` : x.y === ny ? (kn => `${kn ? `<span class="st-good" style="font-size:13px">✓ ${esc(knownLabel(kn).replace('Kendt ændring: ', ''))}</span>` : ''}<button class="btn small${kn ? ' ghost' : ''}" data-act="childKnown" data-c="${x.hit.c.id}" data-l="${x.hit.l.id}" data-ev="${x.ev}" data-m="${x.bm != null ? x.bm + 2 : 1}">${kn ? 'Ret' : 'Notér i ↗ Priser ' + ny}</button>`)(knownChange(x.hit.l, ny)) : x.y === +S.year ? `${x.ev === 'unge' && detectSchedule(x.hit.l.amounts).n >= 11 ? `<span class="st-good" style="font-size:13px">✓ rettet til ${fmt(detectSchedule(x.hit.l.amounts).amt)} kr/md</span>` : ''}<button class="btn small${x.ev === 'unge' && detectSchedule(x.hit.l.amounts).n >= 11 ? ' ghost' : ''}" data-act="editLine" data-c="${x.hit.c.id}" data-l="${x.hit.l.id}">Ret beløb</button>` : '';
    return `<div class="idea" style="padding:8px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span aria-hidden="true">🧒</span><span style="flex:1;min-width:220px"><b>${esc(x.k.name)}</b> ${txt}</span>${btn}</div>`; }).join('');
  const evNy = new Set(ev.filter(x => x.y === ny).map(x => norm(x.k.name)));
  const satsH = kids.filter(k => !evNy.has(norm(k.name))).map(k => { const hit = childLineFor(b, k.name); if (!hit) return ''; const kn = knownChange(hit.l, ny), sc = detectSchedule(hit.l.amounts); if (!sc.n) return '';
    return `<div class="idea" style="padding:8px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span aria-hidden="true">💶</span><span style="flex:1;min-width:220px"><b>${esc(k.name)}</b>: ${fmt(sc.amt)} kr ${schedLabel(sc)} i ${S.year}. ${kn ? `<span class="st-good">✓ ${ny}: ${esc(knownLabel(kn).replace('Kendt ændring: ', ''))}</span>` : `Nyt beløb for ${ny} er ikke noteret.`}</span><button class="btn small${kn ? ' ghost' : ''}" data-act="childKnown" data-c="${hit.c.id}" data-l="${hit.l.id}" data-ev="sats" data-m="1">${kn ? 'Ret' : 'Notér ' + ny + '-beløb'}</button></div>`; }).join('');
  const efter = sv ? kids.map(k => { const p = ymParse(k.born); if (p.y + 16 < +S.year) return ''; const g = (S.goals.items || {})[sv.l.id];
    return `<div class="idea" style="padding:8px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span aria-hidden="true">🎒</span><span style="flex:1;min-width:220px"><b>${esc(k.name)}</b> og efterskole: 9. klasse starter typisk i august ${p.y + 15}, 10. klasse i august ${p.y + 16}.${g && g.deadline ? ` Målet for ${esc(sv.l.name.replace(/^overført til\s*/i, ''))} er sat til ${ymLabel(g.deadline)}.` : ''}</span><button class="btn small ghost" data-act="goalEdit" data-l="${sv.l.id}">${g ? 'Ret mål' : 'Sæt mål'}</button></div>`; }).join('') : '';
  return `<div class="card" id="childCard"><h2 style="display:flex;align-items:center;gap:8px"><span style="flex:1">Børn og ydelser ${(new Date().getFullYear() === +S.year && new Date().getMonth() >= 9) ? stBadge(kids.filter(k => { const h = childLineFor(b, k.name); return h && detectSchedule(h.l.amounts).n && !knownChange(h.l, ny); }).length, 'nye satser mangler', (+S.year + 1) + ' opdateret') : ''}</span><button class="btn small ghost" data-act="children">Ret børn</button></h2>${evH || `<p class="muted" style="margin:0">Ingen ændringer i ydelserne i ${S.year}–${+S.year + 2}.</p>`}${satsH}
    <p class="muted" style="font-size:12.5px;margin:6px 0 0">Satserne reguleres hvert år – tjek de nye beløb på borger.dk.</p></div>`;
}
/* ---------- EFTERSKOLE ---------- */
const EFS_PRICE = 90000, EFS_RATES = 10;
function efsLine(b){ return b ? allLines(b, (l, c) => c.type === 'savings' && /efterskole/i.test(l.name))[0] || null : null; }
function efsData(){ return Object.assign({price: {}, start: {}, dep: {}, known: {}, rates: EFS_RATES}, S.hh.efterskole || {}); }
function efsKids(){ const d = efsData(); return (S.hh.children || []).map(k => { const p = ymParse(k.born); if (!p) return null;
  const dp = (d.dep || {})[k.name] || {}; return {name: k.name, start: d.start[k.name] || ymStr(p.y + 16, 7), price: +(d.price[k.name] ?? EFS_PRICE), known: !!(d.known || {})[k.name], dep: Math.max(0, +dp.v || 0), depYm: dp.ym || ''}; }).filter(Boolean).sort((a, b) => a.start.localeCompare(b.start)); }
function efsDeposits(){
  const ys = Object.keys(S.years).map(Number).sort((a, b) => a - b), dep = {}; let last = 0;
  for (const y of ys){ const h = efsLine(S.years[y]); if (!h) continue; h.l.amounts.forEach((v, m) => { dep[y * 12 + m] = +v || 0; }); const nz = h.l.amounts.map(v => +v || 0).filter(v => v); if (nz.length) last = nz[nz.length - 1]; }
  return {dep, last, maxT: ys.length ? ys[ys.length - 1] * 12 + 11 : 0};
}
function efsSim(extra = 0, xFrom = 0){
  const d = efsData(), kids = efsKids(); if (!kids.length || d.balance == null || !d.asOf) return null;
  const rates = Math.max(1, +d.rates || EFS_RATES), D = efsDeposits(), a = new Date(d.asOf + 'T12:00:00');
  let t = a.getFullYear() * 12 + a.getMonth(); if (a >= lastBankDay(a.getFullYear(), a.getMonth())) t++;
  const t0 = t, pay = {}, add = (tt, x) => { pay[tt] = (pay[tt] || []).concat(x); };
  const out = kids.map(k => { const p = ymParse(k.start), s0 = p.y * 12 + p.m, dep = k.dep, dq = ymParse(k.depYm), tD = dq ? dq.y * 12 + dq.m : s0;
    // Indskuddet kommer oven i skoleårets pris, men betales også fra opsparingen – i den måned, det betales.
    if (dep && tD >= t0) add(tD, {k: k.name, v: dep, dep: true});
    for (let i = 0; i < rates; i++) add(s0 + i, {k: k.name, v: k.price / rates});
    return Object.assign({}, k, {dep, s0, tD, depPaid: !!dep && tD < t0, short: 0, shortDep: 0, balAtStart: 0}); });
  const end = Math.max(...out.map(k => Math.max(k.s0 + rates - 1, k.tD))); let bal = +d.balance; const miss = {};
  for (; t <= end; t++){
    const st = out.find(k => k.s0 === t); if (st) st.balAtStart = Math.round(bal);
    for (const x of pay[t] || []){ if (bal >= x.v) bal -= x.v; else { const kk = out.find(k => k.name === x.k); kk.short += x.v - bal; miss[t] = (miss[t] || 0) + x.v - bal; if (x.dep) kk.shortDep += x.v - bal; bal = 0; } }
    bal += (t <= D.maxT ? (D.dep[t] || 0) : D.last) + (t >= xFrom ? extra : 0);
  }
  out.forEach(k => { k.short = Math.round(k.short); k.shortDep = Math.round(k.shortDep); });
  return {kids: out, rates, t0, total: out.reduce((s2, k) => s2 + k.short, 0), monthly: D.last, end, miss};
}
function efsExtra(xFrom){ const base = efsSim(); if (!base || !base.total) return 0; let lo = 0, hi = 20000; if (efsSim(hi, xFrom).total > 0) return null;
  while (hi - lo > 10){ const mid = Math.round((lo + hi) / 2); if (efsSim(mid, xFrom).total > 0) lo = mid; else hi = mid; } return Math.ceil(hi / 50) * 50; }
function efsCard(b){
  const kids = efsKids(), line = efsLine(remBudget() || b); if (!kids.length || !line) return '';
  const now = new Date(), d = efsData(), sim = efsSim(); if (kids.every(k => ymParse(k.start).y * 12 + 9 < now.getFullYear() * 12 + now.getMonth())) return '';
  const head = (badge) => `<h2 style="display:flex;gap:8px;align-items:center"><span style="flex:1">Efterskole – 10. klasse ${badge}</span><button class="btn small ghost" data-act="efsEdit">Ret</button></h2>`;
  if (!sim) return `<div class="card">${head('<span class="badge stb">skriv saldo</span>')}<p style="margin:0 0 10px">Skriv saldoen på efterskoleopsparingen i dag, så regner appen ud, hvor meget der er sparet op, når ${kids.map(k => esc(k.name) + ' starter (' + ymLabel(k.start) + ')').join(' og ')}, og hvad der evt. skal betales over budgettet i skoleåret.</p><button class="btn small primary" data-act="efsEdit">Skriv saldo</button></div>`;
  const ny = String(now.getFullYear() + 1), yA = S.years[ny] ? ny : String(now.getFullYear()), x = sim.total ? efsExtra(+yA === now.getFullYear() ? now.getFullYear() * 12 + now.getMonth() : +yA * 12) : 0;
  const rows = sim.kids.map(k => { const perRate = Math.round(k.price / sim.rates), tot = k.price + (k.depPaid ? 0 : k.dep), cov = tot - k.short, sR = k.short - k.shortDep;
    return `<div class="idea" style="padding:9px 0"><div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap"><b style="flex:1;min-width:160px">🎒 ${esc(k.name)} · ${ymLabel(k.start)}</b><span class="num" style="white-space:nowrap">${kr(k.price)}${k.known ? '' : ' <span class="badge" title="Anslået pris – ret den, når I kender skolens pris">skøn</span>'} <span class="muted" style="font-size:12px">· ${sim.rates} rater à ${kr(perRate)}${k.dep ? ' + indskud ' + kr(k.dep) : ''}</span></span></div>
      ${k.dep ? `<div class="muted" style="font-size:12.5px;margin-top:2px">Indskud ${kr(k.dep)} ${k.depPaid ? 'er betalt (' + ymLabel(k.depYm) + ') og trukket fra saldoen' : 'trækkes fra opsparingen i ' + ymLabel(ymStr(Math.floor(k.tD / 12), k.tD % 12))} – oven i skoleårets pris.</div>` : ''}
      <div style="font-size:13.5px;margin-top:3px">${k.short ? `Opsparingen dækker ca. <b>${kr(cov)}</b> (${Math.round(cov / tot * 100)} %). Resten, <b>${kr(k.short)}</b>, ${!k.shortDep ? `svarer til ca. <b>${kr(Math.ceil(sR / sim.rates / 50) * 50)}/md</b> over budgettet i skoleåret.` : !sR ? `er en del af indskuddet og betales over budgettet i ${ymLabel(ymStr(Math.floor(k.tD / 12), k.tD % 12))}.` : `fordeler sig sådan: ${kr(k.shortDep)} af indskuddet betales over budgettet i ${ymLabel(ymStr(Math.floor(k.tD / 12), k.tD % 12))}, og ${kr(sR)} svarer til ca. <b>${kr(Math.ceil(sR / sim.rates / 50) * 50)}/md</b> i skoleåret.`}` : `<span class="st-good">✓ Dækket af opsparingen</span> <span class="muted">– ca. ${kr(k.balAtStart)} på kontoen ved start</span>`}</div></div>`; }).join('');
  return `<div class="card" id="efsCard">${head(sim.total ? `<span class="badge acc stb">${kr(sim.total)} via budgettet i skoleåret</span>` : '<span class="badge good stb">✓ Dækket</span>')}
    <p class="muted" style="margin:0 0 4px;font-size:13px">Saldo ${kr(+d.balance)} pr. ${esc(dkDate(d.asOf))} · indbetaling ${kr(sim.monthly)}/md til ${esc(line.l.name.replace(/^overført til\s*/i, ''))} · pris pr. elev efter statsstøtte</p>
    ${rows}
    ${sim.total ? `<div class="box" style="margin-top:8px"><h4 style="margin:0 0 4px">Det er helt i orden ikke at nå det hele</h4><p style="margin:0;font-size:13.5px">Efterskolen betales i rater hen over skoleåret, så resten kan tages af budgettet i de måneder. ${x ? `Vil I spare det hele op, skal opsparingen hæves med ca. <b>${kr(x)}/md</b> (til ${kr(sim.monthly + x)}/md).` : 'Det er ikke realistisk at spare det hele op inden start.'}</p>
      ${x ? `<button class="btn small" data-act="efsApply" data-v="${x}" data-y="${yA}" style="margin-top:8px">Læg +${kr(x)}/md ind i ${yA}</button>` : ''}</div>` : ''}
    <p class="muted" style="font-size:12.5px;margin:8px 0 0">Prisen efter statsstøtte afhænger af husstandsindkomsten – brug skolens prisberegner eller <a href="https://www.efterskolerne.dk" target="_blank" rel="noopener">efterskolerne.dk</a>, og ret prisen, når I kender skolen.</p></div>`;
}
function efsModal(){
  const d = efsData(), kids = efsKids();
  openModal(`<h2>Efterskole – 10. klasse</h2><p class="muted" style="margin:0 0 12px">Saldoen bruges som udgangspunkt, og de månedlige indbetalinger hentes fra budgettet.</p>
    <div class="row2"><label class="field">Saldo på efterskoleopsparingen i dag (kr)<input class="inp num" id="efB" inputmode="decimal" value="${d.balance != null ? fmt(d.balance) : ''}"></label>
    <label class="field">Antal rater i skoleåret<input class="inp num" id="efR" inputmode="numeric" value="${esc(d.rates || EFS_RATES)}"></label></div>
    ${kids.map((k, i) => { const p = ymParse(k.start), dq = ymParse(k.depYm); return `<h4 style="margin:14px 0 6px">${esc(k.name)}</h4><div class="row3" data-ek="${esc(k.name)}"><label class="field">Start<select class="inp" data-k="m">${MONL.map((m, j) => `<option value="${j}" ${p.m === j ? 'selected' : ''}>${m}</option>`).join('')}</select></label><label class="field">År<input class="inp num" data-k="y" inputmode="numeric" value="${p.y}"></label><label class="field">Samlet pris for skoleåret (kr)<input class="inp num" data-k="p" inputmode="decimal" value="${fmt(k.price)}"></label></div>
      <label class="check" style="display:flex;gap:8px;align-items:center;font-size:13.5px;margin:2px 0 6px"><input type="checkbox" data-kk="${esc(k.name)}" ${k.known ? 'checked' : ''}> Endelig samlet pris fra skolen (ellers vises den som skøn)</label>
      <div class="row3" data-ed="${esc(k.name)}"><label class="field">Indskud (kr)<input class="inp num" data-k="dv" inputmode="decimal" placeholder="0" value="${k.dep ? fmt(k.dep) : ''}"></label><label class="field">Betales<select class="inp" data-k="dm">${MONL.map((m, j) => `<option value="${j}" ${(dq ? dq.m : p.m) === j ? 'selected' : ''}>${m}</option>`).join('')}</select></label><label class="field">År<input class="inp num" data-k="dy" inputmode="numeric" value="${dq ? dq.y : p.y - 1}"></label></div>`; }).join('')}
    <p class="muted" style="font-size:12.5px;margin:10px 0 0">Indskuddet kommer oven i skoleårets pris, men tages også fra opsparingen i den måned, det betales. Er det allerede betalt, så skriv saldoen efter indskuddet.</p>
    <p class="muted" style="font-size:12.5px;margin:10px 0 0">Samlet pris = hvad skoleåret koster jer efter statsstøtte, uden indskud. Typisk 70.000–110.000 kr – afhænger af skolen og jeres indkomst.</p>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="efGo">Gem</button></div>`, sheet => {
    MODAL_ACTS = { efGo(){ const nd = {balance: $('#efB').value.trim() === '' ? null : parseNum($('#efB').value), asOf: todayStr(), rates: Math.max(1, parseInt($('#efR').value) || EFS_RATES), price: {}, start: {}, dep: {}, known: {}};
      $$('[data-ek]', sheet).forEach(r => { const g = k => r.querySelector(`[data-k="${k}"]`).value; nd.price[r.dataset.ek] = parseNum(g('p')) || EFS_PRICE; nd.start[r.dataset.ek] = ymStr(parseInt(g('y')) || new Date().getFullYear(), +g('m')); });
      $$('[data-kk]', sheet).forEach(c => { if (c.checked) nd.known[c.dataset.kk] = true; });
      $$('[data-ed]', sheet).forEach(r => { const g = k => r.querySelector(`[data-k="${k}"]`).value, v = parseNum(g('dv')) || 0; if (v > 0) nd.dep[r.dataset.ed] = {v, ym: ymStr(parseInt(g('dy')) || new Date().getFullYear(), +g('dm'))}; });
      S.hh = Object.assign({}, S.hh, {efterskole: nd}); saveHH(); closeModal(); render(); toast('Efterskoleplanen er gemt'); } };
  });
}
function childrenModal(){
  const b = B(), names = childNames(b), kids = names.map(n => (S.hh.children || []).find(k => norm(k.name) === norm(n)) || {name: n, born: ''});
  const row = (k, i) => { const p = ymParse(k.born); return `<div class="row3" data-ck="${i}" style="margin-top:8px"><label class="field">Navn<input class="inp" data-k="name" value="${esc(k.name)}"></label>
    <label class="field">Født (år)<input class="inp num" data-k="y" inputmode="numeric" value="${p ? p.y : ''}" placeholder="fx 2012"></label>
    <label class="field">Måned (valgfri)<select class="inp" data-k="m"><option value="">–</option>${MONL.map((m, j) => `<option value="${j}" ${p && k.born.includes('-') && p.m === j ? 'selected' : ''}>${m}</option>`).join('')}</select></label></div>`; };
  openModal(`<h2>Børn</h2><p class="muted" style="margin:0 0 6px">Bruges til påmindelser om børne- og ungeydelse og efterskole. Gemmes kun i jeres budget.</p>
    <div id="ckRows">${kids.map(row).join('')}</div>
    <div class="inline" style="margin-top:10px"><button class="btn small" data-act="ckAdd">+ Tilføj barn</button></div>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="ckSave">Gem</button></div>`, sheet => {
    MODAL_ACTS = {
      ckAdd(){ const d = document.createElement('div'); d.innerHTML = row({name: '', born: ''}, $$('[data-ck]', sheet).length); $('#ckRows').appendChild(d.firstElementChild); },
      ckSave(){ S.hh.children = $$('[data-ck]', sheet).map(r => { const g = k => r.querySelector(`[data-k="${k}"]`).value.trim(); const y = parseInt(g('y')); return g('name') ? {name: g('name'), born: y ? (g('m') !== '' ? ymStr(y, +g('m')) : String(y)) : ''} : null; }).filter(Boolean); saveHH(); closeModal(); render(); toast('Gemt'); }
    };
  });
}

/* ---------- OPRYDNING ---------- */
function cleanupCandidates(b){
  const prev = S.years[String(+b.year - 1)], out = [];
  for (const {l, c} of allLines(b)){
    if (sum(l.amounts.map(Math.abs)) || isFixedPost(l) || l.ends) continue;
    const pl = prev && findLineIn(prev, l.id); if (pl && sum(pl.l.amounts.map(Math.abs))) continue;
    const ne = noteEnd(l), past = ne && ymParse(ne).y < +b.year, oldYear = (l.name.match(/\b(20\d\d)\b/) || [])[1];
    const why = past ? 'sidste betaling ' + ymLabel(ne) : oldYear && +oldYear < +b.year ? 'hører til ' + oldYear : c.type === 'loan' ? 'lån uden betalinger' : l.oneOff ? 'engangspost uden beløb' : 'ingen beløb' + (pl ? ' i ' + (+b.year - 1) + ' og ' + b.year : ' i år');
    out.push({l, c, why, def: !!(past || (oldYear && +oldYear < +b.year))}); // kun de sikre er valgt på forhånd
  }
  return out;
}
function cleanupModal(){
  const b = B(), list = cleanupCandidates(b), ny = +S.year + 1;
  if (!list.length){ toast('Ingen poster at rydde op i'); return; }
  openModal(`<h2>Ryd op i budgettet</h2><p class="muted" style="margin:0 0 10px">Poster uden beløb i ${esc(S.year)}${S.years[String(+S.year - 1)] ? ' og ' + (+S.year - 1) : ''}. Vælg dem, der ikke skal med længere.</p>
    ${list.map((x, i) => `<label class="chk"><input type="checkbox" data-cu="${i}" ${x.def ? 'checked' : ''}><span><b>${esc(x.l.name)}</b> <span class="muted" style="font-size:13px">· ${esc(x.c.name)} · ${esc(x.why)}</span></span></label>`).join('')}
    <div class="acts"><button class="btn ghost" data-act="cuKeep">Behold alle</button><span class="sp"></span><button class="btn danger" data-act="cuDel">Slet valgte</button><button class="btn primary" data-act="cuEnd">Udgår fra ${ny}</button></div>`, sheet => {
    const sel = () => $$('[data-cu]', sheet).filter(x => x.checked).map(x => list[+x.dataset.cu]);
    const nb = S.years[String(ny)];
    const fromNext = ids => { if (!nb) return; nb.categories.forEach(c => c.lines = c.lines.filter(l => !ids.includes(l.id))); if (nb.linked){ nb.removed = (nb.removed || []).concat(ids); } saveYear(String(ny)); };
    MODAL_ACTS = {
      cuKeep(){ b.cleanSeen = true; saveYear(); closeModal(); render(); },
      cuEnd(){ const x = sel(); if (!x.length){ toast('Vælg mindst én post'); return; } x.forEach(({l}) => l.ends = +S.year); fromNext(x.map(o => o.l.id)); b.cleanSeen = true; saveYear(); closeModal(); render(); toast(`${x.length} post${x.length === 1 ? '' : 'er'} udgår fra ${ny}`); },
      cuDel(){ const x = sel(); if (!x.length) return; confirmModal(`Slet ${x.length} post${x.length === 1 ? '' : 'er'} uden beløb fra ${esc(S.year)}${nb ? ' og ' + ny : ''}?`, 'Slet', () => { const ids = x.map(o => o.l.id); b.categories.forEach(c => c.lines = c.lines.filter(l => !ids.includes(l.id))); if (b.linked) b.removed = (b.removed || []).concat(ids); fromNext(ids); b.cleanSeen = true; saveYear(); render(); toast(`${x.length} post${x.length === 1 ? '' : 'er'} slettet`); }); }
    };
  });
}

/* ---------- ÅRSOPGØRELSE ---------- */
function reportYear(){ const now = new Date(); const py = String(now.getFullYear() - 1); return now.getMonth() <= 1 && S.years[py] ? py : S.year; }
const top5 = a => { const t = x => `<table class="t"><tbody>${x.join('')}</tbody></table>`; return a.length <= 6 ? t(a) : t(a.slice(0, 5)) + `<details class="fold"><summary>Vis ${a.length - 5} mere</summary>${t(a.slice(5))}</details>`; };
function yearReport(y){
  y = String(y || S.year); const b = S.years[y]; if (!b) return; const c = calc(b), prev = S.years[String(+y - 1)], rc = recCount(b), done = rc === 12;
  const planSum = l => sum(l.amounts.map((v, m) => l.plan && l.plan[m] != null ? +l.plan[m] : +v || 0));
  const devs = allLines(b).map(({l, c: cat}) => { const d = sum(l.amounts) - planSum(l); return {l, cat, d: cat.type === 'income' ? -d : d}; }).filter(x => Math.abs(x.d) >= 50).sort((a, b2) => b2.d - a.d);
  const saved = allLines(b, (l, cat) => cat.type === 'savings').reduce((a, {l}) => a + sum(l.amounts), 0);
  const yoy = prev ? allLines(b, (l, cat) => cat.type !== 'income').map(({l, c: cat}) => { const pl = findLineIn(prev, l.id); return {l, cat, a: pl ? sum(pl.l.amounts) : 0, n: sum(l.amounts)}; }).filter(x => x.a && x.n - x.a >= 200 && !riseOk(x.l)).sort((a, b2) => (b2.n - b2.a) - (a.n - a.a)) : [];
  const goals = allLines(b, (l, cat) => cat.type === 'savings').map(({l}) => ({l, g: (S.goals.items || {})[l.id]})).filter(x => x.g && x.g.target);
  const dev = recDevResult(b), ended = allLines(b, l => l.ends || (l.endDate && ymParse(l.endDate).y === +y)).map(x => x.l.name);
  const li = (x, neg) => `<tr><td>${esc(x.l.name)} <span class="muted" style="font-size:12px">· ${esc(x.cat.name)}</span></td><td class="num ${neg ? 'st-good' : 'st-crit'}">${x.d > 0 ? '+' : ''}${fmt(x.d)}</td></tr>`;
  openModal(`<h2>Årsopgørelse ${esc(y)}${done ? '' : ' <span class="badge warn">foreløbig</span>'}</h2><p class="muted" style="margin:0 0 12px">${done ? 'Alle 12 måneder er afstemt.' : rc + ' af 12 måneder er afstemt – resten er budgettal.'}</p>
    <div class="tiles t4">${tile('Årets resultat', `<span class="${c.res < -DEFICIT_LIMIT ? 'st-crit' : 'st-good'}">${c.res >= 0 ? '+' : ''}${kr(c.res)}</span>`, 'mål 0 kr')}${tile('I forhold til budget', `${dev >= 0 ? '+' : ''}${kr(dev)}`, dev >= 0 ? 'bedre end planlagt' : 'dårligere end planlagt')}${tile('Sat til side', kr(saved), 'til opsparing')}${tile('Saldo ultimo december', `<span class="${c.endBal < 0 ? 'st-crit' : 'st-good'}">${kr(c.endBal)}</span>`, 'startsaldo ' + kr(startOf(b)))}</div>
    ${devs.filter(x => x.d > 0).length ? `<h4 style="margin:14px 0 4px">Over budget</h4>${top5(devs.filter(x => x.d > 0).map(x => li(x)))}` : ''}
    ${devs.filter(x => x.d < 0).length ? `<h4 style="margin:14px 0 4px">Under budget</h4>${top5(devs.filter(x => x.d < 0).reverse().map(x => li(x, true)))}` : ''}
    ${yoy.length ? `<h4 style="margin:14px 0 4px">Steget mest siden ${+y - 1}</h4>${top5(yoy.map(x => `<tr><td>${esc(x.l.name)}</td><td class="num muted">${fmt(x.a)}</td><td class="num">${fmt(x.n)}</td><td class="num st-crit">+${fmt(x.n - x.a)}</td></tr>`))}` : ''}
    ${goals.length ? `<h4 style="margin:14px 0 4px">Opsparingsmål</h4>${goals.map(({l, g}) => { const st = goalStatus(l.id, g); return `<p style="margin:2px 0;font-size:14px">${esc(g.name || l.name)}: ${kr(st.bal)} af ${kr(g.target)} (${Math.round(st.pct)} %) ${st.ok ? '<span class="st-good">✓ på sporet</span>' : '<span class="st-crit">⚠ bagud</span>'}</p>`; }).join('')}` : ''}
    ${ended.length ? `<p style="font-size:14px;margin:12px 0 0">Udgået/betalt ud: ${ended.map(esc).join(', ')}.</p>` : ''}
    <div class="acts"><span class="sp"></span>${S.years[String(+y + 1)] ? '' : '<button class="btn" data-act="nyFromReport">Opret budget ' + (+y + 1) + '</button>'}<button class="btn primary" data-act="close">Luk</button></div>`, () => { MODAL_ACTS = { nyFromReport(){ closeModal(); S.year = y; newYearModal(); } }; }, true);
}

/* Betalingsmønster: hyppighed, første måned og seneste beløb */
const FREQS = [[1, 'Hver måned'], [2, 'Hver 2. måned'], [3, 'Kvartalsvis'], [4, 'Hver 4. måned'], [6, 'Halvårligt'], [12, 'Årligt']];
function detectSchedule(amounts){
  const idx = amounts.map((v, i) => +v ? i : -1).filter(i => i >= 0);
  if (!idx.length) return {f: 1, s: 0, amt: 0, n: 0};
  const amt = +amounts[idx[idx.length - 1]];
  if (idx.length === 1) return {f: 12, s: idx[0], amt, n: 1};
  const d = idx.slice(1).map((v, k) => v - idx[k]), cnt = {}; d.forEach(x => cnt[x] = (cnt[x] || 0) + 1);
  let f = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || a - b)[0];
  if (!FREQS.some(x => x[0] === f)) f = FREQS.reduce((a, x) => Math.abs(x[0] - f) < Math.abs(a - f) ? x[0] : a, 1);
  return {f, s: idx[0], amt, n: idx.length};
}
const schedLabel = sc => sc.n ? (FREQS.find(x => x[0] === sc.f) || [0, ''])[1].toLowerCase() + (sc.f > 1 ? ' fra ' + MONL[sc.s] : '') : 'ingen betalinger';
const riseOk = l => l.riseOk != null && +l.riseOk === +info(l).last;
const viaSalaryDef = l => /fastspeed|^mobil/i.test(String(l.name || '').trim());
const viaSalary = l => l.viaSalary != null ? !!l.viaSalary : viaSalaryDef(l);
const isVarLine = l => { const i = info(l); return i.distinct.length > 3 && i.nz.length >= 6; };
function knownBox(l, preset){
  const ny = +S.year + 1, kn = preset || (l.next && +l.next.year === ny ? l.next : null), np = nextPrice(l, ny);
  return `<details class="fold box" ${kn ? 'open' : ''}><summary><b>Kendt prisændring i ${ny}</b>${kn && String(kn.val).trim() !== '' && !isNaN(+kn.val) ? ' · ' + esc(knownLabel(kn)) : ''}</summary>
    <p class="muted" style="margin:6px 0 8px;font-size:13px">Betales ${schedLabel(detectSchedule(l.amounts))}${l.amounts.some(v => +v) ? ' – det samme mønster bruges i ' + ny : ''}. Bruges automatisk, når budget ${ny} oprettes${S.years[String(ny)] && S.years[String(ny)].linked ? ' – og ' + ny + ' opdateres allerede nu' : ''}.${np && !kn ? ' Fra ' + (np.src === 'note' ? 'note' : 'police') + ': ' + fmt(np.monthly) + ' kr pr. betaling.' : ''}</p>
    <div class="row3"><label class="field">Type<select class="inp" id="knKind"><option value="">Ingen</option><option value="amt" ${kn && kn.kind !== 'pct' ? 'selected' : ''}>Nyt beløb pr. betaling</option><option value="pct" ${kn && kn.kind === 'pct' ? 'selected' : ''}>Stigning i %</option></select></label>
    <label class="field">Beløb / %<input class="inp num" id="knVal" inputmode="decimal" value="${kn ? String(kn.val).replace('.', ',') : ''}" placeholder="fx 459 eller 3,5"></label>
    <label class="field">Fra måned<select class="inp" id="knFrom">${MONL.map((m, k) => `<option value="${k + 1}" ${kn && +kn.from === k + 1 ? 'selected' : ''}>${m}</option>`).join('')}</select></label></div>
    <label class="field" style="margin-top:8px;max-width:280px">Ny hyppighed (valgfri)<select class="inp" id="knFreq"><option value="">Uændret</option>${FREQS.map(([v, t]) => `<option value="${v}" ${kn && +kn.f === v ? 'selected' : ''}>${t} fra den valgte måned</option>`).join('')}</select></label>
    ${preset && preset.hint ? `<p class="muted" style="font-size:12.5px;margin:6px 0 0">${preset.hint}</p>` : ''}</details>`;
}
function setKnown(l, kind, val, from, f){
  const v = parseNum(val);
  if (!kind || !String(val).trim() || isNaN(v)) { delete l.next; return; }
  l.next = {year: +S.year + 1, kind, val: v, from: +from || 1}; if (+f && kind === 'amt') l.next.f = +f;
}
function knownModal(){
  const b = B(), ny = +S.year + 1; let q = '';
  const rows = () => allLines(b, (l, c) => c.type !== 'savings' || true).filter(({l, c}) => !resetsYearly(c) || isFixedPost(l)).filter(({l, c}) => !q || norm(l.name + ' ' + c.name).includes(norm(q)));
  const draw = () => { $('#knBody').innerHTML = rows().map(({l, c}) => { const kn = l.next && +l.next.year === ny ? l.next : null, np = nextPrice(l, ny), i = info(l);
    return `<tr data-kl="${l.id}"><td><b>${esc(l.name)}</b><div class="muted" style="font-size:12px">${esc(c.name)} · nu ${fmt(i.last)} kr ${schedLabel(detectSchedule(l.amounts))}${np && !kn ? ` · <span title="Bruges hvis du ikke skriver andet">${np.src === 'note' ? 'note' : 'police'}: ${fmt(np.monthly)}</span>` : ''}</div></td>
      <td><select class="inp" data-k="kind" style="min-width:150px"><option value="">–</option><option value="amt" ${kn && kn.kind !== 'pct' ? 'selected' : ''}>Nyt beløb</option><option value="pct" ${kn && kn.kind === 'pct' ? 'selected' : ''}>Stigning %</option></select></td>
      <td><input class="inp num" data-k="val" aria-label="Nyt beløb" inputmode="decimal" style="width:100px" value="${kn ? String(kn.val).replace('.', ',') : ''}"></td>
      <td><select class="inp" data-k="from">${MONL.map((m, k) => `<option value="${k + 1}" ${kn && +kn.from === k + 1 ? 'selected' : ''}>${m.slice(0, 3)}</option>`).join('')}</select></td></tr>`; }).join(''); };
  openModal(`<h2>Kendte prisændringer i ${ny}</h2><p class="muted" style="margin:0 0 10px">Skriv nye priser eller stigninger, så snart I kender dem (fx brev fra forsikring, el, abonnementer, løn). De bruges automatisk, når budget ${ny} oprettes${S.years[String(ny)] && S.years[String(ny)].linked ? ` – og det eksisterende ${ny}-budget opdateres med det samme` : ''}.</p>
    <input class="inp" id="knQ" placeholder="Søg post…" style="margin-bottom:8px">
    <div class="tscroll" style="max-height:55vh"><table class="t" style="font-size:13.5px"><thead><tr><th>Post</th><th style="text-align:left">Ændring</th><th style="text-align:left">Beløb / %</th><th style="text-align:left">Fra</th></tr></thead><tbody id="knBody"></tbody></table></div>
    <p class="muted" style="font-size:12.5px;margin:8px 0 0">“Nyt beløb” er prisen pr. betaling (fx pr. måned). Ændringer fra en forsikringspolice eller note bruges automatisk, medmindre du skriver noget andet her.</p>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="knSave">Gem</button></div>`, sheet => {
    const collect = () => $$('#knBody tr', sheet).forEach(tr => { const hit = findLineIn(b, tr.dataset.kl); if (!hit) return; const g = k => tr.querySelector(`[data-k="${k}"]`).value; setKnown(hit.l, g('kind'), g('val'), g('from')); });
    draw();
    $('#knQ').addEventListener('input', e => { collect(); q = e.target.value; draw(); });
    sheet.addEventListener('input', e => { const tr = e.target.closest('tr[data-kl]'); if (tr && e.target.dataset.k === 'val' && e.target.value.trim() && !tr.querySelector('[data-k="kind"]').value) tr.querySelector('[data-k="kind"]').value = /%/.test(e.target.value) ? 'pct' : 'amt'; });
    MODAL_ACTS = { knSave(){ collect(); saveYear(); closeModal(); render(); const n = allLines(b).filter(({l}) => knownChange(l, ny)).length; toast(n ? `${n} kendte ændring${n > 1 ? 'er' : ''} til ${ny} gemt` : 'Gemt'); } };
  }, true);
}
function delModal(cid, lid){
  const b = B(), cat = findCat(cid), l = findLine(cid, lid), ny = String(+S.year + 1), nb = S.years[ny], inNext = nb && findLineIn(nb, lid);
  const recAmt = l.amounts.some((v, m) => +v && isRec(b, m));
  confirmModal(`Slet "${esc(l.name)}" helt fra ${esc(S.year)}${inNext ? ' og ' + ny : ''}? ${recAmt ? '<br><b class="st-crit">Posten har beløb i afstemte måneder – de forsvinder også, så saldoen ændrer sig.</b><br>' : ''}Skal posten bare stoppe, så vælg i stedet "Slutter på en dato" i posten.`, 'Slet', () => {
    cat.lines = cat.lines.filter(x => x.id !== l.id); if (b.linked){ b.removed = b.removed || []; b.removed.push(l.id); }
    if (inNext){ inNext.c.lines = inNext.c.lines.filter(x => x.id !== lid); if (nb.linked){ nb.removed = nb.removed || []; if (!nb.removed.includes(lid)) nb.removed.push(lid); } saveYear(ny); }
    saveYear(); render(); toast(l.name + ' er slettet'); });
}
function endModal(cid, lid){
  const b = B(), cat = findCat(cid), l = findLine(cid, lid), ny = String(+S.year + 1), nb = S.years[ny], inNext = nb && findLineIn(nb, lid);
  const recAmt = l.amounts.some((v, m) => +v && isRec(b, m)), lastPaid = l.amounts.reduce((a, v, m) => +v && isRec(b, m) ? m : a, -1);
  const defM = Math.max(lastPaid, new Date().getFullYear() === +S.year ? new Date().getMonth() - 1 : -1);
  openModal(`<h2>${esc(l.name)} udgår</h2><p class="muted" style="margin:0 0 12px">${esc(cat.name)} · ${esc(S.year)}</p>
    <div class="box"><h4>Udgår fra budgettet (anbefalet)</h4><p class="muted" style="margin:0 0 8px;font-size:13.5px">Posten bevares i ${esc(S.year)} med de beløb, der allerede er betalt, så historik og afstemning passer. Senere måneder sættes til 0, og posten kommer ikke med i ${ny}.</p>
      <label class="field" style="max-width:280px">Sidste betaling<select class="inp" id="enM"><option value="-1">Ingen betalinger i ${esc(S.year)}</option>${MONL.map((m, k) => `<option value="${k}" ${k === defM ? 'selected' : ''}>${m}${isRec(b, k) ? ' ✓' : ''}${+l.amounts[k] ? ' – ' + fmt(l.amounts[k]) + ' kr' : ''}</option>`).join('')}</select></label>
      ${inNext ? `<p style="margin:8px 0 0;font-size:13.5px">Posten fjernes også fra budget ${ny}.</p>` : ''}
      <div class="inline" style="margin-top:10px"><button class="btn primary" data-act="enGo">Udgår</button></div></div>
    <div class="box"><h4>Slet helt</h4><p class="muted" style="margin:0 0 8px;font-size:13.5px">Fjerner posten og alle dens beløb fra ${esc(S.year)}${inNext ? ' og ' + ny : ''}.${recAmt ? ' <b class="st-crit">Posten har beløb i afstemte måneder – de forsvinder også, så saldoen ændrer sig.</b>' : ''}</p>
      <button class="btn danger" data-act="enDel">Slet ${esc(l.name)}</button></div>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button></div>`, () => {
    const dropNext = () => { if (!inNext) return; inNext.c.lines = inNext.c.lines.filter(x => x.id !== lid); if (nb.linked){ nb.removed = nb.removed || []; if (!nb.removed.includes(lid)) nb.removed.push(lid); } saveYear(ny); };
    MODAL_ACTS = {
      enGo(){ const lm = +$('#enM').value; let kept = 0; l.endBackup = l.amounts.slice();
        for (let m = lm + 1; m < 12; m++){ if (!+l.amounts[m]) continue; if (isRec(b, m)){ kept++; continue; } l.amounts[m] = 0; }
        l.ends = +S.year; l.endDate = lm >= 0 ? ymStr(+S.year, lm) : ymStr(+S.year - 1, 11); delete l.next; dropNext(); saveYear(); closeModal(); render();
        toast(`${l.name} udgår${inNext ? ' – fjernet fra ' + ny : ''}${kept ? ` (${kept} afstemt${kept > 1 ? 'e' : ''} måned${kept > 1 ? 'er' : ''} bevaret)` : ''}`); },
      enDel(){ confirmModal(`Slet "${esc(l.name)}" helt fra ${esc(S.year)}${inNext ? ' og ' + ny : ''}? Det kan ikke fortrydes.`, 'Slet', () => {
        cat.lines = cat.lines.filter(x => x.id !== l.id); if (b.linked){ b.removed = b.removed || []; b.removed.push(l.id); } dropNext(); saveYear(); render(); toast(l.name + ' er slettet'); }); }
    };
  });
}
function endChoice(l, cat, isNew){
  const e = ymParse(l.endDate), ne = !isNew && !e && !l.oneOff ? noteEnd(l) : null, st = l.oneOff ? 'one' : (e || ne) ? 'end' : 'go';
  const pe = e || (ne ? ymParse(ne) : null), ys = Array.from({length: 12}, (_, i) => +S.year - 1 + i);
  return `<div class="box" style="margin-top:12px"><h4>Hvornår slutter posten?</h4>
    <div class="chips" style="margin:0" role="radiogroup">${[['go', 'Fortsætter næste år'], ['one', 'Kun i år'], ['end', 'Slutter på en dato']].map(([v, t]) => `<label class="chip ${st === v ? 'on' : ''}" style="cursor:pointer"><input type="radio" name="lmEndSt" value="${v}" ${st === v ? 'checked' : ''} style="position:absolute;opacity:0">${t}</label>`).join('')}</div>
    <div id="lmEndRow" style="margin-top:10px;${st === 'end' ? '' : 'display:none'}"><div class="row2"><label class="field">Sidste betaling – måned<select class="inp" id="edM">${MONL.map((m, k) => `<option value="${k}" ${pe && pe.m === k ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
      <label class="field">År<select class="inp" id="edY">${ys.map(y => `<option ${pe && pe.y === y ? 'selected' : ''}>${y}</option>`).join('')}</select></label></div>
      <p class="muted" style="font-size:12.5px;margin:6px 0 0">${ne && !e ? 'Udfyldt fra noten. ' : ''}Senere måneder sættes til 0, og posten kommer ikke med efter slutdatoen. Frigjorte penge kan planlægges under Oversigt.</p></div>
    <p class="muted" id="lmOneHint" style="font-size:12.5px;margin:6px 0 0;${st === 'one' ? '' : 'display:none'}">Beløbet nulstilles, når næste års budget laves – fx ekstra indbetalinger eller en enkelt udgift.</p></div>`;
}
function endBox(l, cat){
  const e = ymParse(l.endDate), ne = !e ? noteEnd(l) : null, ys = Array.from({length: 12}, (_, i) => +S.year - 1 + i);
  return `<details class="fold box" ${e || cat.type === 'loan' ? 'open' : ''}><summary><b>Slutter</b>${e ? ' · sidste betaling ' + ymLabel(l.endDate) : ''}</summary>
    <p class="muted" style="margin:6px 0 8px;font-size:13px">Fx et lån eller en aftale med slutdato. Posten stopper af sig selv, og I kan vælge, hvad de frigjorte penge skal bruges til (under Oversigt).${ne ? ` Noten nævner <b>${ymLabel(ne)}</b>.` : ''}</p>
    <div class="row2"><label class="field">Sidste betaling – måned<select class="inp" id="edM"><option value="">–</option>${MONL.map((m, k) => `<option value="${k}" ${(e ? e.m : ne ? ymParse(ne).m : -1) === k ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
    <label class="field">År<select class="inp" id="edY"><option value="">Ingen slutdato</option>${ys.map(y => `<option ${(e ? e.y : ne ? ymParse(ne).y : 0) === y ? 'selected' : ''}>${y}</option>`).join('')}</select></label></div>
    ${!e && ne ? '<p class="muted" style="font-size:12.5px;margin:6px 0 0">Udfyldt fra noten – gem for at bruge den.</p>' : ''}</details>`;
}
function openChildKnown(cid, lid, ev, from){
  const l = findLine(cid, lid), saved = l && knownChange(l, +S.year + 1);
  const hint = ev === 'sats' ? 'Børne- og ungeydelsen reguleres hvert år pr. 1. januar. Skriv det nye beløb pr. betaling – pr. kvartal for børneydelse (se borger.dk).' : ev === 'unge' ? 'Ungeydelsen udbetales hver måned med et lavere beløb end børneydelsen. Skriv det månedlige beløb (se borger.dk). Måneden er et skøn ud fra fødselsmåneden – ret den, hvis den ikke passer.' : 'Barnet skifter aldersgruppe, så beløbet pr. kvartal falder. Skriv det nye beløb (se borger.dk).';
  lineModal(cid, lid, {kn: saved ? Object.assign({}, saved, {hint}) : {kind: 'amt', val: '', from: Math.min(12, Math.max(1, from || 1)), f: ev === 'unge' ? 1 : 0, hint}});
}
function lineModal(cid, lid, opts = {}){
  const cat = findCat(cid); const isNew = !lid;
  const l = isNew ? {id:'', name:'', amounts:Array(12).fill(0)} : findLine(cid, lid);
  const sc = detectSchedule(l.amounts), bb0 = B(), firstOpen = (bb0.rec || []).findIndex(x => !x);
  const prevB0 = S.years[String(+S.year - 1)], prevHit = !isNew && prevB0 ? findLineIn(prevB0, l.id) : null, prevL = prevHit && sum(prevHit.l.amounts) ? prevHit.l : null;
  const recN = isNew ? 0 : l.amounts.filter((v, m) => isRec(bb0, m)).length;
  const fromDef = firstOpen >= 0 ? firstOpen : (+S.year === new Date().getFullYear() ? new Date().getMonth() : 0);
  openModal(`<h2>${isNew ? 'Ny post i ' + esc(cat.name) : esc(l.name)}</h2><p class="muted" style="margin:0 0 14px">${esc(cat.name)} · ${esc(S.year)}</p>
    <label class="field">Navn<input class="inp" id="lmName" value="${esc(l.name)}" placeholder="fx Netflix"></label>
    <div class="box"><h4>Hurtigudfyld</h4>
      ${sc.n ? `<p class="muted" style="margin:0 0 8px;font-size:13px">Registreret: <b>${schedLabel(sc)}</b>, seneste beløb ${fmt(sc.amt)} kr</p>` : ''}
      <div class="row3"><label class="field">Beløb pr. betaling<input class="inp num" id="qfAmt" inputmode="decimal" placeholder="0" value="${sc.amt ? kr0(sc.amt) : ''}"></label>
      <label class="field">Hyppighed<select class="inp" id="qfFreq">${FREQS.map(([v, t]) => `<option value="${v}" ${sc.f === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="field">Første betaling i<select class="inp" id="qfStart">${MONL.map((m, i) => `<option value="${i}" ${sc.s === i ? 'selected' : ''}>${m}</option>`).join('')}</select></label></div>
      <p class="banner warn" id="qfWarn" style="display:none;margin:8px 0 0">Du har skrevet et nyt beløb pr. betaling, men månederne er ikke ændret. Tryk <b>Udfyld hele året</b> eller <b>Brug ny pris</b>, og gem derefter.</p>
      <div class="inline" style="margin-top:8px"><button class="btn small" data-act="qfApply" title="Nulstiller året og indsætter beløbet efter hyppigheden">Udfyld hele året</button>
      <span class="muted" style="font-size:13px">eller ny pris fra</span><select class="inp" id="qfFrom" style="width:auto">${MONL.map((m, i) => `<option value="${i}" ${i === fromDef ? 'selected' : ''}>${m}</option>`).join('')}</select><button class="btn small" data-act="qfFromApply" title="Beholder månederne før og bruger det nye beløb efter hyppigheden fra den valgte måned">Brug ny pris</button></div>
      <details class="fold" style="margin-top:10px"><summary style="font-size:13.5px">Andre måder at udfylde på</summary>
      <div class="inline" style="margin-top:8px"><label class="field">Eller fordel et årsbeløb jævnt<input class="inp num" id="qfYear" inputmode="decimal" placeholder="fx 12.000"></label><button class="btn small" data-act="qfSpread">Fordel</button></div>
      ${!isNew && (prevL || recN) ? `<div class="inline" style="margin-top:8px">${prevL ? `<button class="btn small" data-act="qfAvgPrev" title="Totalen for ${+S.year - 1} delt med 12">Snit af ${+S.year - 1}: ${fmt(Math.round(sum(prevL.amounts) / 12))}/md</button>` : ''}${recN ? `<button class="btn small" data-act="qfAvgRec" title="Gennemsnittet af de afstemte måneder bruges i resten af året">Snit af afstemte måneder i resten af året</button>` : ''}</div>` : ''}
    </details>
    </div>
    <div class="months" style="margin-top:14px">${l.amounts.map((v, m) => `<label>${MON[m]}${isRec(B(), m) ? ' ✓' : ''}${l.plan && l.plan[m] != null && +l.plan[m] !== +v ? ` <span class="muted">(budget ${fmt(l.plan[m])})</span>` : ''}<input class="num lm" inputmode="decimal" data-m="${m}" value="${kr0(v)}"></label>`).join('')}</div>
    <p class="muted" style="margin:8px 0 0">I alt: <b class="num" id="lmTot">${kr(sum(l.amounts))}</b></p>
    ${endChoice(l, cat, isNew)}
    ${isNew ? '' : knownBox(l, opts.kn)}
    <label class="field" style="margin-top:8px">Note<textarea class="inp" id="lmNote" placeholder="fx aftalenr., hvornår prisen ændres…">${esc(l.note || '')}</textarea></label>
    <details class="fold" style="margin-top:10px" ${(!isNew && (riseOk(l) || l.avg != null || l.keep)) ? 'open' : ''}><summary>Flere indstillinger</summary>
      <label class="field" style="margin-top:8px">Ved nyt år<select class="inp" id="lmAvg"><option value="">Automatisk${isVarLine(l) && cat.type === 'expense' ? ' (gennemsnit – svingende forbrug)' : ''}</option><option value="1" ${l.avg === true ? 'selected' : ''}>Gennemsnit: årets total ÷ 12 hver måned</option><option value="0" ${l.avg === false ? 'selected' : ''}>Samme mønster som i år</option></select></label>
      <label class="chk" style="margin-top:8px"><input type="checkbox" id="lmKeep" ${l.keep ? 'checked' : ''}><span>Behold beløb præcis som i år ved nyt år (ingen automatisk justering)</span></label>
      <label class="chk"><input type="checkbox" id="lmRiseOk" ${!isNew && riseOk(l) ? 'checked' : ''}><span>Prisændringen er forklaret – vis den ikke som stigning</span></label>
      <label class="chk"><input type="checkbox" id="lmSalary" ${viaSalary(l) ? 'checked' : ''}><span>Trækkes fra lønkontoen – samme beløb overføres fra budgetkontoen</span></label>
      ${resetsYearly(cat) ? `<label class="chk"><input type="checkbox" id="lmFixed" ${isFixedPost(l) ? 'checked' : ''}><span>Fast post i ${esc(cat.name)} – bevares med 0 kr ved nyt år (ellers fjernes den)</span></label>` : ''}
    </details>
    ${isNew ? '' : docsHtml(l.id)}
    <div class="acts">${isNew ? '' : '<button class="btn danger" data-act="lmEnd">Slet…</button><button class="btn" data-act="lmBulk">⇉ Ret flere måneder</button>'}<span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="lmSave">Gem</button></div>`,
    sheet => {
      const tot = () => $('#lmTot').textContent = kr(sum($$('.lm', sheet).map(i => parseNum(i.value))));
      sheet.addEventListener('change', e => { if (e.target.name === 'lmEndSt'){ const v = e.target.value; $$('[name=lmEndSt]', sheet).forEach(r => r.closest('.chip').classList.toggle('on', r.checked)); $('#lmEndRow').style.display = v === 'end' ? '' : 'none'; $('#lmOneHint').style.display = v === 'one' ? '' : 'none'; } });
      sheet.addEventListener('input', e => { if (e.target.classList.contains('lm')) tot(); });
      sheet.addEventListener('focusout', e => { if (e.target.classList.contains('lm')) e.target.value = kr0(parseNum(e.target.value)); });
      const setAll = arr => { $$('.lm', sheet).forEach((i, m) => i.value = kr0(arr[m])); tot(); };
      const cur = () => $$('.lm', sheet).map(i => parseNum(i.value));
      MODAL_ACTS = {
        qfApply(){ const a = parseNum($('#qfAmt').value), f = +$('#qfFreq').value, s = +$('#qfStart').value; setAll(Array.from({length:12}, (_, m) => (m >= s && (m - s) % f === 0) ? a : 0)); },
        qfAvgPrev(){ setAll(Array(12).fill(Math.round(sum(prevL.amounts) / 12))); toast('Snit af ' + (+S.year - 1) + ' indsat – husk at gemme'); },
        qfAvgRec(){ const arr = cur(), rm = arr.map((v, m) => isRec(B(), m) ? v : null).filter(v => v != null); const per = Math.round(sum(rm) / rm.length); setAll(arr.map((v, m) => isRec(B(), m) ? v : per)); toast('Snit ' + fmt(per) + ' kr/md i de ikke-afstemte måneder'); },
        qfSpread(){ const y = parseNum($('#qfYear').value); const per = Math.round(y / 12); setAll(Array.from({length:12}, (_, m) => m === 11 ? y - per * 11 : per)); },
        qfFromApply(){ const a = parseNum($('#qfAmt').value), f = +$('#qfFreq').value, s0 = +$('#qfStart').value, from = +$('#qfFrom').value; const arr = cur(); for (let m = from; m < 12; m++) arr[m] = (((m - s0) % f) + f) % f === 0 ? a : 0; setAll(arr); toast('Ny pris fra ' + MONL[from] + ' – husk at gemme'); },
        lmBulk(){ closeModal(); bulkModal(cid, lid); },
        lmEnd(){ closeModal(); delModal(cid, lid); },
        lmUnEnd(){ if (l.endBackup) l.endBackup.forEach((v, m) => { if (!isRec(B(), m) && !+l.amounts[m]) l.amounts[m] = v; }); delete l.endBackup; delete l.ends; delete l.endDate; delete l.freedTo; const nb = S.years[String(+S.year + 1)]; if (nb && nb.removed) nb.removed = nb.removed.filter(x => x !== l.id); saveYear(); closeModal(); render(); toast('Posten fortsætter i ' + (+S.year + 1)); },
        lmDelete(){ confirmModal(`Slet "${esc(l.name)}" fra ${esc(S.year)}?`, 'Slet', () => { cat.lines = cat.lines.filter(x => x.id !== l.id); const bb = B(); if (bb.linked){ bb.removed = bb.removed || []; bb.removed.push(l.id); } saveYear(); render(); }); },
        lmSave(){
          const name = $('#lmName').value.trim(); if (!name){ $('#lmName').focus(); return; }
          { const qa = parseNum($('#qfAmt').value), q0 = sc.amt ? parseNum(kr0(sc.amt)) : 0, months = cur(), untouched = months.every((v, m) => v === (+l.amounts[m] || 0));
            if (qa && !isNaN(qa) && !months.some(v => v)) MODAL_ACTS.qfApply();
            else if (!isNew && qa && !isNaN(qa) && qa !== q0 && untouched){ const w = $('#qfWarn'); if (w){ w.style.display = ''; w.scrollIntoView({behavior: 'smooth', block: 'center'}); } return; } }
          const oldNote = isNew ? '' : (l.note || '');
          const target = isNew ? {id: uniqueLineId(name)} : l;
          const na = cur(); if (!isNew) na.forEach((v, m) => { if (isRec(B(), m) && v !== (+l.amounts[m] || 0)) keepPlan(target, m); });
          Object.assign(target, {name, amounts: na});
          const endSt = (sheet.querySelector('[name=lmEndSt]:checked') || {}).value || 'go', one = endSt === 'one', keep = $('#lmKeep').checked, note = $('#lmNote').value.trim();
          { const vs = $('#lmSalary').checked; if (vs === viaSalaryDef(target)) delete target.viaSalary; else target.viaSalary = vs; }
          { delete target.account; if ($('#lmRiseOk').checked) target.riseOk = info(target).last; else delete target.riseOk; }
          { const av = $('#lmAvg').value; av === '1' ? target.avg = true : av === '0' ? target.avg = false : delete target.avg; }
          one ? target.oneOff = true : delete target.oneOff; keep ? target.keep = true : delete target.keep; note ? target.note = note : delete target.note;
          if ($('#lmFixed')) target.keepInReset = $('#lmFixed').checked;
          if ($('#knKind')) setKnown(target, $('#knKind').value, $('#knVal').value, $('#knFrom').value, $('#knFreq') ? $('#knFreq').value : '');
          if (endSt === 'end'){ target.endDate = ymStr(+$('#edY').value, +$('#edM').value); const z = applyEndToYear(B(), target); if (z) toast(`${target.name} slutter efter ${ymLabel(target.endDate)} – ${z} måned${z > 1 ? 'er' : ''} sat til 0`); }
          else { if ((target.endDate || target.ends) && !isNew) Object.keys(S.years).filter(y => +y > +S.year).forEach(y => { const yb = S.years[y]; if (yb.removed && yb.removed.includes(target.id)){ yb.removed = yb.removed.filter(x => x !== target.id); saveYear(y); } }); if (target.endDate || target.ends){ if (target.endBackup) target.endBackup.forEach((v, m) => { if (!isRec(B(), m) && !+target.amounts[m]) target.amounts[m] = v; }); } delete target.endDate; delete target.freedTo; delete target.ends; delete target.endBackup; }
          if (!isNew) propagateEnd(target);
          if (isNew) cat.lines.push(target);
          saveYear();
          /* Noten følger med til næste års budget, hvis den ikke er rettet dér */
          if (!isNew && note !== oldNote){ const ny = String(+S.year + 1), nb = S.years[ny], hh = nb && findLineIn(nb, target.id); if (hh && (hh.l.note || '') === oldNote){ if (note) hh.l.note = note; else delete hh.l.note; saveYear(ny); } }
          closeModal(); render();
        }
      };
    });
}
function uniqueLineId(name){ const ids = new Set(); Object.values(S.years).forEach(b => b.categories.forEach(c => c.lines.forEach(l => ids.add(l.id)))); let id = slug(name); while (ids.has(id)) id = slug(name) + '-' + uid().slice(0, 3); return id; }
function catModal(cid){
  const isNew = !cid, cat = isNew ? {name:'', type:'expense'} : findCat(cid);
  openModal(`<h2>${isNew ? 'Ny kategori' : 'Redigér kategori'}</h2>
    <label class="field" style="margin-top:12px">Navn<input class="inp" id="cmName" value="${esc(cat.name)}"></label>
    <label class="field" style="margin-top:10px">Type<select class="inp" id="cmType">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${cat.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <p class="muted" style="font-size:13px">Typen bruges til analyser: forsikringer vises under Forsikringer, lån og opsparing justeres ikke automatisk ved nyt år.</p>
    <label class="chk"><input type="checkbox" id="cmReset" ${resetsYearly(cat) ? 'checked' : ''}><span><b>Nulstil ved nyt budgetår</b> – kun faste poster (fx Renter og Regulering) bevares, med 0 kr</span></label>
    ${isNew ? '' : `<div class="inline"><button class="btn small" data-act="cmUp">↑ Flyt op</button><button class="btn small" data-act="cmDown">↓ Flyt ned</button></div>`}
    <div class="acts">${isNew ? '' : '<button class="btn danger" data-act="cmDel">Slet kategori</button>'}<span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="cmSave">Gem</button></div>`, () => {
    const b = B();
    const move = d => { const i = b.categories.indexOf(cat), j = i + d; if (j < 0 || j >= b.categories.length) return; [b.categories[i], b.categories[j]] = [b.categories[j], b.categories[i]]; saveYear(); closeModal(); render(); };
    MODAL_ACTS = {
      cmUp(){ move(-1); }, cmDown(){ move(1); },
      cmDel(){ confirmModal(`Slet kategorien "${esc(cat.name)}" og alle ${cat.lines.length} poster i ${esc(S.year)}?`, 'Slet', () => { b.categories = b.categories.filter(c => c !== cat); saveYear(); render(); }); },
      cmSave(){ const n = $('#cmName').value.trim(); if (!n) return; cat.name = n; cat.type = $('#cmType').value; cat.yearReset = $('#cmReset').checked; if (isNew){ let id = slug(n); while (b.categories.some(c => c.id === id)) id += '-2'; cat.id = id; cat.lines = []; b.categories.push(cat); } saveYear(); closeModal(); render(); }
    };
  });
}

/* ---------- SEARCH & FILTER ---------- */
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/æ/g, 'ae').replace(/ø/g, 'oe');
const filterActive = () => !!(S.f.q.trim() || S.f.cat || S.f.kind);
const FKINDS = [['', 'Alle poster'], ['month', 'Betales i måned…'], ['dev', 'Afviger fra budget'], ['rise', 'Steget i pris'], ['big', 'Over 10.000 kr/år'], ['monthly', 'Faste månedlige'], ['oneoff', 'Engangsposter'], ['note', 'Har note'], ['zero', 'Uden beløb']];
function matchLine(l, cat, mm){
  const f = S.f, q = f.q.trim();
  if (q){
    const qn = norm(q);
    if (/^-?[\d.,]+$/.test(q)){ const n = parseNum(q); if (!(l.amounts.some(v => Math.round(+v) === Math.round(n)) || Math.round(sum(l.amounts)) === Math.round(n))) return false; }
    else { const hay = norm([l.name, l.note, cat.name, TYPES[cat.type], (S.ins.lines[l.id] || {}).provider, l.oneOff ? 'engang' : ''].join(' ')); const words = hay.split(/[^a-z0-9]+/); if (!qn.split(/\s+/).every(w => w.length >= 4 ? hay.includes(w) : words.some(x => x.startsWith(w)))) return false; }
  }
  if (f.cat && cat.id !== f.cat) return false;
  const i = f.kind ? info(l) : null;
  switch (f.kind){
    case 'month': return (+l.amounts[f.m] || 0) !== 0;
    case 'dev': if (mm != null) return planOf(l, mm) !== (+l.amounts[mm] || 0); return !!(l.plan && l.plan.some((p, m) => p != null && +p !== (+l.amounts[m] || 0)));
    case 'rise': return i.distinct.length >= 2 && i.distinct.length <= 3 && i.last > i.base * 1.03;
    case 'big': return Math.abs(i.total) >= 10000;
    case 'monthly': return i.nz.length === 12;
    case 'oneoff': return !!l.oneOff;
    case 'note': return !!l.note;
    case 'zero': return i.total === 0;
  }
  return true;
}
function syncBanner(b){ const n = b.linked ? pendingFromPrev(S.year).length : 0; return n ? `<div class="banner">🔄 ${n} post${n > 1 ? 'er' : ''} er ændret i ${+S.year - 1}, men du har selv rettet ${n > 1 ? 'dem' : 'den'} i ${esc(S.year)}. <button class="btn small" data-act="syncReview">Gennemse</button></div>` : ''; }
function zeroToggle(b, rec){
  const key = rec ? 'afstem' : 'budget', m = rec ? curRecMonth(b) : null, on = !!hideZero[key];
  const n = allLines(b).filter(({l}) => isZeroLine(l, m)).length;
  return `<button class="btn small ghost" data-act="toggleZero" data-k="${key}" aria-pressed="${on}" title="${rec ? 'Poster uden beløb i ' + MONL[m] : 'Poster uden beløb i hele året'}">${on ? `👁 Vis poster med 0 kr (${n} skjult)` : `🙈 Skjul poster med 0 kr (${n})`}</button>`;
}
function filterSummary(b){
  let n = 0, inc = 0, exp = 0; const fm = S.tab === 'afstem' ? curRecMonth(b) : null;
  b.categories.forEach(cat => cat.lines.forEach(l => { if (matchLine(l, cat, fm)){ n++; cat.type === 'income' ? inc += sum(l.amounts) : exp += sum(l.amounts); } }));
  if (!filterActive()) return `${n} poster`;
  return `<b>${n}</b> ${n === 1 ? 'post' : 'poster'}${exp ? ' · udgifter ' + kr(exp) + '/år' : ''}${inc ? ' · indtægter ' + kr(inc) + '/år' : ''} <button class="btn ghost small" data-act="clearFlt">Ryd filter</button>`;
}
function filterBar(b, rec){
  const f = S.f;
  const nf = (f.cat ? 1 : 0) + (f.kind ? 1 : 0);
  return `<div class="card fbar ${filterActive() ? 'act' : ''} ${store.get('flt.open') === '1' ? 'open' : ''}" style="padding:12px"><div class="fgrid">
    <input type="search" class="inp" data-flt="q" value="${esc(f.q)}" placeholder="Søg på post, note, selskab eller beløb…" aria-label="Søg poster" enterkeyhint="search">
    <button class="btn only-m" data-act="fltTog" aria-expanded="${store.get('flt.open') === '1'}">Filtre${nf ? ` (${nf})` : ''}</button>
    <select class="inp" data-flt="cat" aria-label="Kategori"><option value="">Alle kategorier</option>${b.categories.map(c => `<option value="${c.id}" ${f.cat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
    <select class="inp" data-flt="kind" aria-label="Filter">${FKINDS.filter(k => !(rec && k[0] === 'month')).map(([k, n]) => `<option value="${k}" ${f.kind === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
    ${f.kind === 'month' && !rec ? `<select class="inp" data-flt="m" aria-label="Måned">${MONL.map((x, i) => `<option value="${i}" ${+f.m === i ? 'selected' : ''}>${x}</option>`).join('')}</select>` : ''}
  </div><div class="ffoot"><div class="fsum muted" id="fsum" style="margin:0;flex:1">${filterSummary(b)}</div>${zeroToggle(b, rec)}</div></div>`;
}
function refreshList(){
  const b = B(); if (!b) return; const fl = $('#flist'); if (!fl) return;
  fl.innerHTML = S.tab === 'afstem' ? recList(b, curRecMonth(b)) : budgetList(b);
  const fs = $('#fsum'); if (fs){ fs.innerHTML = filterSummary(b); const fb = fs.closest('.fbar'); if (fb) fb.classList.toggle('act', !!filterActive()); }
}

/* ---------- RECONCILE ---------- */
function keepPlan(l, m){ if (!l.plan) l.plan = Array(12).fill(null); if (l.plan[m] == null) l.plan[m] = +l.amounts[m] || 0; }
function recDevResult(b){ let d = 0; b.categories.forEach(c => c.lines.forEach(l => { if (!l.plan) return; for (let m = 0; m < 12; m++) if (isRec(b, m) && l.plan[m] != null){ const x = (+l.amounts[m] || 0) - (+l.plan[m] || 0); d += c.type === 'income' ? x : -x; } })); return d; }
function curRecMonth(b){
  if (S.recMonth != null) return S.recMonth;
  const now = new Date(), cur = +b.year === now.getFullYear() ? now.getMonth() : 11;
  for (let m = 0; m <= cur; m++) if (!isRec(b, m)) return m;
  return cur;
}
/* nyt budgetbeløb: afstemte måneder røres ikke, og er det faktiske beløb allerede skrevet ind, ændres kun budgettet bag det */
function setPlan(b, l, m, v){ if (isRec(b, m)) return false; const a = +l.amounts[m] || 0;
  if (l.plan && l.plan[m] != null && a !== +l.plan[m]){ if (+l.plan[m] === v) return false; l.plan[m] = v; return true; }
  if (a === v) return false; l.amounts[m] = v; if (l.plan && l.plan[m] != null) l.plan[m] = v; return true; }
const planOf = (l, m) => l.plan && l.plan[m] != null ? +l.plan[m] : (+l.amounts[m] || 0);
function vReconcile(){
  const b = B(), m = curRecMonth(b), done = isRec(b, m), Mn = MONL[m][0].toUpperCase() + MONL[m].slice(1);
  let h = `<h1>Afstem ${MONL[m]} ${esc(S.year)}</h1><p class="sub">1. Ret beløbene til det, der faktisk skete. 2. Tjek saldoen mod banken. 3. Markér måneden som afstemt.</p>
  <div class="chips mrow">${MON.map((mn, i) => `<button class="chip ${isRec(b, i) ? 'done' : ''} ${i === m ? 'on' : ''}" data-act="recMonth" data-m="${i}">${isRec(b, i) ? '✓ ' : ''}${mn}</button>`).join('')}</div>
  <div class="card" id="recTop">${recTop(b, m)}</div>
  <div class="toolbar rtb">
    <button class="btn small" data-act="newPost" data-m="${m}"><span class="tl-l">+ Ny post</span><span class="tl-s">+ Post</span></button>
    <button class="btn small" data-act="shot">📷 <span class="tl-l">Skærmbillede fra banken</span><span class="tl-s">Skærmbillede</span></button>
    <button class="btn small" data-act="csv">⇪ <span class="tl-l">Importér kontoudtog</span><span class="tl-s">Kontoudtog</span></button>
    </div>` + primoCard(b, m) + filterBar(b, true) + `<div id="flist">${recList(b, m)}</div>`;
  h += `<div class="card" id="recSum">${recSummary(b, m)}</div>`;
  return h;
}
/* status øverst på Afstem: hvor langt er vi, og hvad mangler */
function recTop(b, m){
  const c = calc(b), done = isRec(b, m), Mn = MONL[m][0].toUpperCase() + MONL[m].slice(1), bank = b.bank && b.bank[m] != null && b.bank[m] !== '' ? +b.bank[m] : null, diff = bank == null ? null : whole(bank - c.end[m]);
  const nd = allLines(b).filter(({l}) => planOf(l, m) !== (+l.amounts[m] || 0)).length, on = S.f.kind === 'dev';
  return `<div class="rt-l"><b>${done ? `<span class="st-good">✓ ${Mn} er afstemt</span>` : `${Mn} er ikke afstemt`}</b><span class="muted">${nd ? `${nd} post${nd > 1 ? 'er' : ''} afviger fra budgettet` : 'Alle poster følger budgettet'} · ${diff == null ? 'banksaldo mangler' : diff === 0 ? '<span class="st-good">saldoen stemmer</span>' : `<span class="st-crit">${kr(Math.abs(diff))} i difference</span>`}</span></div>
    <div class="rt-b">${nd || on ? `<button class="btn small" data-act="recDev" aria-pressed="${on}">${on ? 'Vis alle poster' : 'Vis kun afvigelser'}</button>` : ''}<button class="btn small ${done ? '' : 'primary'}" data-act="recEnd">${done ? 'Se opsummering ↓' : 'Saldo og afslutning ↓'}</button></div>`;
}
const recShut = new Set(); // kategorier, der er foldet sammen under afstemning (måned:kategori)
function recList(b, m){
  let h = '', shown = 0; const empty = [];
  for (const cat of b.categories){
    const rows = cat.lines.filter(l => (!hideZero.afstem || keepVisible(l) || !isZeroLine(l, m)) && matchLine(l, cat, m));
    shown += rows.length;
    if (!rows.length){ if (!filterActive()) empty.push(cat); continue; }
    const ndv = rows.filter(l => planOf(l, m) !== (+l.amounts[m] || 0)).length, shut = !filterActive() && recShut.has(m + ':' + cat.id);
    h += `<div class="card rcat ${shut ? 'shut' : ''}" style="padding:0;overflow:hidden"><div class="cathead" data-act="recShut" data-m="${m}" data-c="${cat.id}"><svg class="caret" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg><h3><span class="cn">${esc(cat.name)}</span><span class="hint">${rows.length} post${rows.length === 1 ? '' : 'er'}${ndv ? ` · ${ndv} afviger` : ''}</span></h3><button class="btn ghost small" data-act="newPost" data-m="${m}" data-c="${cat.id}" aria-label="Ny post i ${esc(cat.name)}"><span class="tl-l">+ Ny post</span><span class="tl-s">+</span></button></div><table class="rc"><colgroup><col><col class="c-b"><col class="c-f"><col class="c-d"><col class="c-a"></colgroup><thead><tr><th>Post</th><th class="hide-s">Budget</th><th>Faktisk</th><th><span class="tl-l">Afvigelse</span><span class="tl-s">Afv.</span></th><th></th></tr></thead><tbody>
      ${rows.map(l => { const p = planOf(l, m), a = +l.amounts[m] || 0, d = a - p;
        return `<tr class="${d ? 'changed' : ''} ${!a && !p ? 'zero' : ''}"><td>${esc(l.name)}<div class="muted pl-s" style="font-size:11.5px">budget ${fmt(p)}</div></td><td class="num hide-s">${fmt(p)}</td>
          <td><input class="num" inputmode="decimal" data-rcl="${l.id}" data-c="${cat.id}" value="${kr0(a)}" placeholder="0" aria-label="${esc(l.name)} faktisk ${MONL[m]}"></td>
          <td class="num" data-dv="${l.id}">${devTxt(d, cat.type)}</td>
          <td><button class="btn ghost small" data-act="recBulk" data-c="${cat.id}" data-l="${l.id}" data-m="${m}" title="Brug eller ret beløbet i flere måneder" aria-label="Ret flere måneder for ${esc(l.name)}"><span class="tl-l">⇉ Flere måneder</span><span class="tl-s">⋯</span></button></td></tr>`; }).join('')}
    </tbody></table></div>`;
  }
  if (empty.length) h += `<div class="card"><h2 style="margin-bottom:8px">Uden beløb i ${MONL[m]} <span class="hint">tryk for at tilføje en post</span></h2><div class="inline" style="flex-wrap:wrap">${empty.map(c => `<button class="btn small" data-act="newPost" data-m="${m}" data-c="${c.id}">+ ${esc(c.name)}</button>`).join('')}</div></div>`;
  if (!shown) h += `<div class="card empty" style="padding:30px"><p class="muted" style="margin:0">${filterActive() ? 'Ingen poster matcher søgningen.' : 'Ingen poster med beløb i denne måned.'}</p></div>`;
  return h;
}
/* saldo primo for måneden – det, afstemningen bygger på */
function primoInfo(b, m){
  const c = calc(b), prev = m === 0 ? prevBudget() : b, pm = m === 0 ? 11 : m - 1;
  const src = m === 0 ? (b.startAuto && prev ? `overført fra saldo ultimo december ${+S.year - 1}` : 'indtastet som startsaldo under Budget')
    : `= beregnet saldo ultimo ${MONL[pm]}`;
  const pBank = prev && prev.bank && prev.bank[pm] != null && prev.bank[pm] !== '' ? +prev.bank[pm] : null;
  return { val: c.start[m], src, prevRec: prev ? isRec(prev, pm) : null, pBank, pDiff: pBank == null ? null : whole(pBank - c.start[m]), pm, hasPrev: !!prev };
}
function primoCard(b, m){
  const p = primoInfo(b, m), pn = m === 0 ? `december ${+S.year - 1}` : MONL[p.pm];
  const recTxt = !p.hasPrev ? '' : p.prevRec ? ` · <span class="st-good">✓ ${esc(pn)} er afstemt</span>` : ` · <span class="st-warn">${esc(pn)} er ikke afstemt</span>`;
  const warn = p.pDiff != null && Math.abs(p.pDiff) > REC_ROUND
    ? `<p class="st-warn" style="margin:8px 0 0;font-size:13px">⚠ Banken stod på ${kr(p.pBank)} ultimo ${esc(pn)} – ${kr(Math.abs(p.pDiff))} ${p.pDiff > 0 ? 'mere' : 'mindre'} end saldo primo. Afstem ${esc(pn)} først, så ${MONL[m]} starter rigtigt.</p>` : '';
  const ok = p.pDiff != null && Math.abs(p.pDiff) <= REC_ROUND ? `<p class="st-good" style="margin:8px 0 0;font-size:13px">✓ Banken stod på ${kr(p.pBank)} ultimo ${esc(pn)} – det passer med saldo primo.</p>` : '';
  const ask = p.hasPrev ? `<label class="field" style="margin:10px 0 0;max-width:280px">Saldo i banken ultimo ${esc(pn)}<input class="inp num" inputmode="decimal" data-pbank="${m}" value="${p.pBank == null ? '' : fmt(p.pBank)}" placeholder="tjek i netbanken"></label>` : '';
  if (isMob() && !warn && p.prevRec !== false) return `<div class="card primo pf"><details class="fold mfold" data-mf="primo" ${store.get('mf.primo') === '1' ? 'open' : ''}><summary>Saldo primo ${MONL[m]} <b class="num">${kr(p.val)}</b>${p.prevRec ? ' <span class="st-good">✓</span>' : ''}</summary><small class="muted">${esc(p.src)}${recTxt}</small>${ask}${ok}</details></div>`;
  return `<div class="card primo"><div class="primo-l"><span class="muted">Saldo primo ${MONL[m]} ${esc(S.year)}</span><b class="num">${kr(p.val)}</b><small class="muted">${esc(p.src)}${recTxt}</small></div>${ask}${warn}${ok}</div>`;
}
/* ---------- HJÆLP NÅR SALDOEN IKKE STEMMER ---------- */
const REC_ROUND = 2;   // op til ±2 kr er afrunding og bogføres som regulering
function recDiffHelp(b, m, diff, c){
  const ad = Math.abs(diff), sign = `${diff > 0 ? '+' : ''}${kr(diff)}`;
  const more = diff > 0 ? 'Der står mere på kontoen end beregnet' : 'Der står mindre på kontoen end beregnet';
  if (ad <= REC_ROUND) return `<div class="rc-help good"><p style="margin:0"><b>Difference: ${sign}</b> – det er afrunding.</p>
    <p class="muted" style="margin:4px 0 8px;font-size:13px">Afvigelser på op til ${REC_ROUND} kr bogføres som regulering. Det sker automatisk, når du markerer måneden som afstemt.</p>
    <button class="btn small" data-act="recReg">Bogfør som regulering nu</button></div>`;
  const hints = recHints(b, m, diff, c);
  return `<div class="rc-help"><p style="margin:0"><span class="st-crit"><b>Difference: ${sign}</b></span> – ${more.toLowerCase()}.</p>
    ${hints.length ? `<p style="margin:10px 0 4px;font-weight:600">Hvor kan fejlen ligge?</p><ol class="rc-hints">${hints.map(h => `<li>${h}</li>`).join('')}</ol>` : '<p class="muted" style="margin:8px 0 0;font-size:13px">Ingen poster passer med differencen. Gennemgå posterne mod kontoudtoget – eller importér det, så sammenligner appen for jer.</p>'}
    <p class="muted" style="margin:10px 0 0;font-size:13px">Kan I ikke finde den? <button class="btn small" data-act="recReg">Bogfør ${kr(-diff)} som regulering</button></p></div>`;
}
function recHints(b, m, diff, c){
  const ad = Math.abs(diff), out = [], near = (x, y) => Math.abs(Math.abs(x) - Math.abs(y)) <= REC_ROUND && Math.abs(x) > 0;
  const lines = allLines(b).map(({l, c: cat}) => ({l, cat, a: +l.amounts[m] || 0, p: planOf(l, m), inc: cat.type === 'income'}));
  const jump = l => `<button class="btn ghost small" data-act="recJump" data-l="${esc(l.id)}">Gå til ${esc(l.name)}</button>`;
  const seen = new Set(), add = (k, h) => { if (seen.has(k) || out.length >= 8) return; seen.add(k); out.push(h); };
  /* 1. Renter: kassekreditrenter trækkes kvartalsvis */
  const rl = renterLine(b);
  if (rl){
    const ip = creditInterestPlan(b), exp = ip ? ip.out[m] : 0, a = +rl.amounts[m] || 0, q = m % 3 === 2;
    if ((q || a) && ad <= Math.max(1000, 3 * (exp || 0))){
      const nv = whole(a - diff);
      add('renter', `<b>Renter</b> – ${q ? `renterne på kassekreditten trækkes i ${MONL[m]}` : 'der er bogført renter i måneden'}. I appen står der ${kr(a)}${exp && !isRec(b, m) ? ` (beregnet ca. ${kr(exp)})` : ''}. Er differencen renter, skal posten være <b>${kr(nv)}</b>${nv < 0 ? ' (rente-indtægt)' : ''}.
        <div class="inline" style="margin-top:6px"><button class="btn small primary" data-act="recRente" data-v="${nv}">Ret Renter til ${kr(nv)}</button></div>`);
    }
  }
  /* 2. En post med præcis det beløb – ikke trukket, trukket to gange eller udeblevet */
  for (const x of lines){
    if (/^(renter|regulering)$/i.test(x.l.name)) continue;
    if (near(x.a, ad)){
      const why = x.inc ? (diff < 0 ? 'er måske ikke kommet ind på kontoen endnu' : 'er måske kommet ind to gange') : (diff > 0 ? 'er måske ikke trukket endnu' : 'er måske trukket to gange');
      add('a' + x.l.id, `<b>${esc(x.l.name)}</b> (${kr(x.a)}) ${why}. ${jump(x.l)}`);
    } else if (!x.a && near(x.p, ad)){
      const why = x.inc ? (diff > 0 ? 'er budgetteret, men står til 0 – er den kommet ind?' : '') : (diff < 0 ? 'er budgetteret, men står til 0 – er den trukket alligevel?' : '');
      if (why) add('p' + x.l.id, `<b>${esc(x.l.name)}</b> (budget ${kr(x.p)}) ${why} ${jump(x.l)}`);
    }
  }
  /* 3. Trukket i en anden måned end budgetteret */
  for (const x of lines){
    if (/^(renter|regulering)$/i.test(x.l.name)) continue;
    for (const [o, txt] of [[m + 1, 'næste'], [m - 1, 'forrige']]){
      if (o < 0 || o > 11) continue; const v = +x.l.amounts[o] || 0;
      if (!near(v, ad) || near(x.a, ad)) continue;
      const early = txt === 'næste';
      const ok = x.inc ? (early ? diff > 0 : diff < 0) : (early ? diff < 0 : diff > 0);
      if (ok) add('o' + x.l.id + o, `<b>${esc(x.l.name)}</b> (${kr(v)} i ${MONL[o]}) er måske ${x.inc ? (early ? 'kommet ind' : 'ikke kommet ind') : (early ? 'trukket' : 'ikke trukket')} ${early ? `allerede i ${MONL[m]}` : `før ${MONL[o]}`}. ${jump(x.l)}`);
    }
  }
  /* 4. Fortegnsfejl: en post står som udgift i stedet for indtægt (eller omvendt) – så er differencen det dobbelte */
  for (const x of lines){ if (x.a && near(2 * x.a, ad) && !near(x.a, ad)) add('s' + x.l.id, `<b>${esc(x.l.name)}</b> (${kr(x.a)}) – differencen er præcis det dobbelte. Er beløbet bogført med forkert fortegn eller i forkert kategori? ${jump(x.l)}`); }
  /* 5. To poster tilsammen */
  if (out.length < 4){
    const ch = lines.filter(x => x.a && !/^(renter|regulering)$/i.test(x.l.name));
    outer: for (let i = 0; i < ch.length; i++) for (let j = i + 1; j < ch.length; j++){
      if (near(ch[i].a + ch[j].a, ad)){ add('2' + ch[i].l.id + ch[j].l.id, `<b>${esc(ch[i].l.name)}</b> og <b>${esc(ch[j].l.name)}</b> giver tilsammen ${kr(ch[i].a + ch[j].a)}. Mangler begge – eller er begge med to gange? `); break outer; }
    }
  }
  /* 6. Tastefejl: ombyttede cifre giver en difference, der kan deles med 9 */
  if (ad >= 9 && ad % 9 === 0){
    const cand = lines.filter(x => x.a && x.a !== x.p && Math.abs(x.a - x.p) % 9 === 0 && Math.abs(x.a - x.p) === ad);
    add('nine', `Differencen kan deles med 9. Det sker typisk, når to cifre er byttet om, fx 1.540 skrevet som 1.450. ${cand.length ? `Tjek ${cand.map(x => `<b>${esc(x.l.name)}</b>`).join(', ')}.` : 'Tjek de beløb, I har rettet i måneden.'}`);
  }
  /* 7. Fejlen stammer fra forrige måned */
  if (m > 0){
    const pb = b.bank && b.bank[m - 1] != null ? whole(b.bank[m - 1] - c.end[m - 1]) : null;
    if (pb && near(pb, diff)) add('prev', `Saldoen i ${MONL[m - 1]} afveg også med ${kr(pb)}. Fejlen stammer sandsynligvis fra ${MONL[m - 1]} – ret den der, så stemmer ${MONL[m]} også.`);
    else if (!isRec(b, m - 1)) add('prevopen', `${MONL[m - 1][0].toUpperCase() + MONL[m - 1].slice(1)} er ikke afstemt. Saldoen bygger videre på den måned, så afstem den først.`);
  }
  /* 8. Ændrede poster i måneden */
  const ch = lines.filter(x => x.a !== x.p && !/^(renter|regulering)$/i.test(x.l.name)).sort((x, y) => Math.abs(y.a - y.p) - Math.abs(x.a - x.p));
  if (ch.length && out.length < 6) add('changed', `Dobbelttjek de poster, I har rettet i ${MONL[m]}: ${restList(ch.map(x => `${esc(x.l.name)} (${kr(x.p)} → ${kr(x.a)})`), 4)}`);
  return out;
}
function devTxt(d, type){ if (!d) return '<span class="muted">–</span>'; const good = type === 'income' ? d > 0 : d < 0; return `<span class="${good ? 'st-good' : 'st-crit'}">${d > 0 ? '+' : ''}${fmt(d)}</span>`; }
/* ---------- KORT FORTALT OM MÅNEDEN ----------
   look = bør ses efter eller justeres, info = overblik. Vises under Afstem og lige efter, at måneden er markeret som afstemt. */
/* de første n, og resten bag "Vis n mere" */
const restList = (a, n) => a.length <= n + 1 ? a.join(' · ') + '.' : `${a.slice(0, n).join(' · ')} <details class="fold" style="margin:2px 0 0"><summary>Vis ${a.length - n} mere</summary>${a.slice(n).join(' · ')}</details>`;
function recPoints(b, m){
  const c = calc(b), look = [], info = [], Mn = MONL[m], sg = v => (v > 0 ? '+' : '') + kr(v), skip = /^(renter|regulering)$/i;
  const go = (l, txt) => ` <button class="btn ghost small" data-act="recGo" data-m="${m}" data-l="${esc(l.id)}">${txt || 'Se posten'}</button>`;
  const rows = allLines(b).map(({l, c: cat}) => { const a = +l.amounts[m] || 0, p = planOf(l, m); return {l, cat, a, p, d: a - p, inc: cat.type === 'income'}; }).filter(x => x.a || x.p);
  const used = new Set(), dev = sum(rows.map(x => x.inc ? x.d : -x.d)), res = c.inc[m] - c.exp[m];
  const bank = b.bank && b.bank[m] != null ? b.bank[m] : null, diff = bank == null ? null : whole(bank - c.end[m]);
  if (diff == null) look.push('Saldoen er <b>ikke tjekket mod banken</b>. Skriv saldoen fra netbanken, ellers kan en fejl blive overset.');
  else if (Math.abs(diff) > REC_ROUND) look.push(`Saldoen afviger <b>${sg(diff)}</b> fra banken. Se "Hvor kan fejlen ligge?" under Afstem.`);
  else info.push('Saldoen stemmer med banken.');
  if (m > 0 && !isRec(b, m - 1)) look.push(`${MONL[m - 1][0].toUpperCase() + MONL[m - 1].slice(1)} er ikke afstemt, så startsaldoen kan være forkert.`);
  rows.filter(x => x.p && !x.a && !skip.test(x.l.name)).forEach(x => { used.add(x.l.id); look.push(`<b>${esc(x.l.name)}</b> (${kr(x.p)}) ${x.inc ? 'er ikke kommet ind' : 'er ikke trukket'}. Kommer den i en anden måned?${go(x.l)}`); });
  rows.filter(x => !used.has(x.l.id) && !skip.test(x.l.name) && x.p >= 50 && Math.abs(x.a - 2 * x.p) <= Math.max(2, x.p * .02)).forEach(x => { used.add(x.l.id); look.push(`<b>${esc(x.l.name)}</b> er præcis dobbelt så høj som budgettet (${kr(x.a)} mod ${kr(x.p)}). Er den ${x.inc ? 'kommet ind' : 'trukket'} to gange?${go(x.l)}`); });
  // samme vej flere afstemte måneder i træk = budgettet rammer ikke
  rows.filter(x => !used.has(x.l.id) && !skip.test(x.l.name) && Math.abs(x.d) >= 50 && Math.abs(x.d) >= .1 * Math.abs(x.p || 1)).forEach(x => { let n = 1, t = x.d;
    for (let k = m - 1; k >= 0; k--){ const q = planOf(x.l, k), v = +x.l.amounts[k] || 0; if (!isRec(b, k)) break; if (!q && !v) continue; const d = v - q; if (Math.sign(d) !== Math.sign(x.d) || Math.abs(d) < 50) break; n++; t += d; }
    if (n >= 2 && x.p){ used.add(x.l.id); look.push(`<b>${esc(x.l.name)}</b> har ligget ${x.d > 0 ? 'over' : 'under'} budgettet ${n} gange i træk (i alt ${sg(t)}). Overvej at rette de kommende måneder.${m < 11 ? ` <button class="btn ghost small" data-act="recBulk" data-c="${esc(x.cat.id)}" data-l="${esc(x.l.id)}" data-m="${m}">Ret flere måneder</button>` : ''}`); } });
  rows.filter(x => !used.has(x.l.id) && !skip.test(x.l.name) && x.p && Math.abs(x.d) >= 300 && Math.abs(x.d) >= .5 * x.p).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).forEach(x => { used.add(x.l.id); look.push(`<b>${esc(x.l.name)}</b> er langt fra budgettet: ${kr(x.a)} mod ${kr(x.p)} (${sg(x.d)}). Er beløbet rigtigt?${go(x.l)}`); });
  info.unshift(`${Mn[0].toUpperCase() + Mn.slice(1)} gav <b>${sg(res)}</b>, ${Math.abs(dev) < 5 ? 'som budgetteret' : `${kr(Math.abs(dev))} <span class="${dev > 0 ? 'st-good' : 'st-crit'}">${dev > 0 ? 'bedre' : 'dårligere'}</span> end budgettet`}.`);
  const big = rows.filter(x => !used.has(x.l.id) && x.p && !skip.test(x.l.name) && Math.abs(x.d) >= 25).sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
  if (big.length) info.push(`Største afvigelser: ${restList(big.map(x => `${esc(x.l.name)} ${sg(x.d)}`), 3)}`);
  const nw = rows.filter(x => !x.p && x.a && !skip.test(x.l.name)); if (nw.length) info.push(`Ikke i budgettet: ${restList(nw.map(x => `${esc(x.l.name)} ${kr(x.a)}`), 4)}`);
  const hit = rows.filter(x => x.p && Math.abs(x.d) < 25).length, tot = rows.filter(x => x.p).length; if (tot) info.push(`${hit} af ${tot} poster ramte budgettet.`);
  const rg = rows.find(x => /^regulering$/i.test(x.l.name) && x.a); if (rg) (Math.abs(rg.a) > REC_ROUND ? look : info).push(`Der er bogført ${kr(rg.a)} som regulering${Math.abs(rg.a) > REC_ROUND ? ' – en difference, der ikke er fundet' : ' (afrunding)'}.`);
  return {look, info, c, dev}; }
function recYearPoints(b, m, c){ const out = [], a = deficitAdvice(b), sg = v => (v > 0 ? '+' : '') + kr(v);
  out.push(`Året ventes at ende på <b class="${a ? 'st-crit' : 'st-good'}">${sg(c.res)}</b> (målet er 0).${a && a.months ? ` ${kr(a.per)} mere pr. person om måneden fra ${MONL[a.from]} bringer det i 0.` : c.res > DEFICIT_LIMIT * 3 ? ' Der er plads til at sætte overførslerne ned.' : ' Intet at justere.'}`);
  if (m < 11){ let lo = m + 1; for (let k = m + 1; k < 12; k++) if (c.end[k] < c.end[lo]) lo = k; const cr = creditAmt(), v = c.end[lo]; out.push(`Laveste saldo resten af året: ${kr(v)} i ${MONL[lo]}${v < 0 ? (cr && v >= -cr ? ' – inden for kassekreditten' : cr ? ' – <b class="st-crit">ud over kassekreditten</b>' : ' – <b class="st-crit">kontoen går i minus</b>') : ''}.`); }
  return out; }
function recBrief(b, m, year){ const r = recPoints(b, m), info = r.info.concat(year ? recYearPoints(b, m, r.c) : []), ul = (a, st) => `<ul style="margin:4px 0 0;padding-left:20px;display:flex;flex-direction:column;gap:6px;font-size:14px${st || ''}">${a.map(x => `<li>${x}</li>`).join('')}</ul>`;
  return `<div id="recBrief">${r.look.length ? `<h4 style="margin:10px 0 0">⚠ Se efter (${r.look.length})</h4>${ul(r.look)}` : '<p class="st-good" style="margin:8px 0 0;font-weight:600">✓ Intet tyder på fejl</p>'}<h4 style="margin:12px 0 0">Overblik</h4>${ul(info)}</div>`; }
function recBriefModal(b, m, only){
  const more = offerFuture(b, m, only, true) || !!deficitAdvice(b), next = () => { closeModal(); if (more) setTimeout(() => { if (!offerFuture(b, m, only) && deficitAdvice(b)) raiseModal(); }, 300); };
  openModal(`<h2>${MONL[m][0].toUpperCase() + MONL[m].slice(1)} ${isRec(b, m) ? 'er afstemt ✓' : '– kort fortalt'}</h2>${recBrief(b, m, true)}
    <p class="muted" style="font-size:12.5px;margin:12px 0 0">Du finder opsummeringen igen under Afstem ved at vælge ${MONL[m]}.</p>
    <div class="acts"><span class="sp"></span>${more ? '<button class="btn" data-act="close">Luk</button><button class="btn primary" data-act="briefNext">Videre til justeringer</button>' : '<button class="btn primary" data-act="close">OK</button>'}</div>`, () => { MODAL_ACTS = {briefNext: next}; });
}
function recSummary(b, m){
  const c = calc(b); let pi = 0, pe = 0;
  b.categories.forEach(cat => cat.lines.forEach(l => { const p = planOf(l, m); if (cat.type === 'income') pi += p; else pe += p; }));
  const bank = b.bank && b.bank[m] != null ? b.bank[m] : null, diff = bank == null ? null : whole(bank - c.end[m]), done = isRec(b, m);
  const resDev = (c.inc[m] - pi) - (c.exp[m] - pe);
  const nw = new Date(), begun = done || +b.year < nw.getFullYear() || (+b.year === nw.getFullYear() && m <= nw.getMonth());
  return `<h2>Opsummering ${MONL[m]}</h2>${begun ? recBrief(b, m, false) + '<h4 style="margin:16px 0 6px">Tallene</h4>' : ''}
    <div class="tscroll"><table class="t"><thead><tr><th></th><th>Budget</th><th>Faktisk</th><th>Afvigelse</th></tr></thead><tbody>
      <tr><td>Saldo primo ${MONL[m]}</td><td class="num">${fmt(c.start[m])}</td><td class="num">${fmt(c.start[m])}</td><td></td></tr>
      <tr><td>Indtægter</td><td class="num">${fmt(pi)}</td><td class="num">${fmt(c.inc[m])}</td><td class="num">${devTxt(c.inc[m] - pi, 'income')}</td></tr>
      <tr><td>Udgifter</td><td class="num">${fmt(pe)}</td><td class="num">${fmt(c.exp[m])}</td><td class="num">${devTxt(c.exp[m] - pe, 'expense')}</td></tr>
      <tr class="tot"><td>Månedens resultat</td><td class="num">${fmt(pi - pe)}</td><td class="num">${fmt(c.inc[m] - c.exp[m])}</td><td class="num">${devTxt(resDev, 'income')}</td></tr>
      <tr class="tot"><td>Saldo ultimo ${MONL[m]}</td><td class="num">${fmt(c.start[m] + pi - pe)}</td><td class="num">${fmt(c.end[m])}</td><td class="num">${devTxt(resDev, 'income')}</td></tr>
    </tbody></table></div>
    <div class="row2" style="margin-top:14px;align-items:end">
      <div><div class="muted" style="font-size:12.5px">Beregnet saldo ultimo ${MONL[m]}</div><div style="font-size:20px;font-weight:650" class="num">${kr(c.end[m])}</div></div>
      <label class="field">Saldo i banken ultimo ${MONL[m]}<input class="inp num" inputmode="decimal" data-bank="${m}" value="${bank == null ? '' : fmt(bank)}" placeholder="fx ${fmt(c.end[m])}"></label>
    </div>
    ${diff == null ? '<p class="muted" style="font-size:13px;margin:8px 0 0">Indtast saldoen fra netbanken for at tjekke, at alt stemmer.</p>' : diff === 0 ? '<p class="st-good" style="margin:8px 0 0">✓ Saldoen stemmer med banken.</p>' : recDiffHelp(b, m, diff, c)}
    <p class="muted" style="font-size:13px;margin:10px 0 0">Årets forventede resultat efter afstemning: <b class="${c.res < -DEFICIT_LIMIT ? 'st-crit' : 'st-good'}">${(c.res >= 0 ? '+' : '') + kr(c.res)}</b> <span class="muted">(mål 0 · saldo ultimo december ${kr(c.endBal)})</span></p>
    <div class="toolbar" style="margin:14px 0 0">${done ? '<button class="btn" data-act="recOpen">Genåbn måned</button>' : `<button class="btn primary" data-act="recMark">✓ Markér ${MONL[m]} som afstemt</button>`}</div>`;
}

/* ---------- RET FLERE MÅNEDER ---------- */
function monthPicker(sel, b, cur, preview, fromIdx){
  if (fromIdx == null) fromIdx = cur && cur.from != null ? cur.from : 0;
  return `<div class="mgrid">${MON.map((mn, i) => `<button type="button" class="mchip ${sel.has(i) ? 'on' : ''} ${isRec(b, i) ? 'rec' : ''}" data-act="mpChip" data-mi="${i}" aria-pressed="${sel.has(i)}"><span>${mn}</span><b>${cur ? (kr0(cur[i]) || '–') : ''}</b><small>${preview && sel.has(i) ? fmt(preview[i]) : ''}</small></button>`).join('')}</div>
    <div class="selrow"><span class="muted" style="font-size:12.5px">Vælg:</span>
      <button type="button" class="btn small" data-act="mpSel" data-k="all">Alle</button>
      <span class="muted" style="font-size:12.5px">fra</span><select id="mpFrom" aria-label="Fra måned">${MONL.map((x, i) => `<option value="${i}" ${i === fromIdx ? 'selected' : ''}>${x}</option>`).join('')}</select><button type="button" class="btn small" data-act="mpSel" data-k="from">og resten af året</button>
      ${cur ? '<button type="button" class="btn small" data-act="mpSel" data-k="paid">Kun med betaling</button>' : ''}
      <button type="button" class="btn small" data-act="mpSel" data-k="open">Kun ikke-afstemte</button>
      <button type="button" class="btn small" data-act="mpSel" data-k="none">Ingen</button></div>`;
}
function mpHandle(a, t, sel, b, cur){
  if (a === 'mpChip'){ const i = +t.dataset.mi; sel.has(i) ? sel.delete(i) : sel.add(i); return true; }
  if (a === 'mpSel'){ const k = t.dataset.k, from = +($('#mpFrom') || {value: 0}).value;
    if (k !== 'from' && k !== 'paid' && k !== 'open') sel.clear();
    if (k === 'all') for (let i = 0; i < 12; i++) sel.add(i);
    if (k === 'from'){ sel.clear(); for (let i = from; i < 12; i++) sel.add(i); }
    if (k === 'paid'){ const keep = [...sel]; sel.clear(); (keep.length ? keep : [...Array(12).keys()]).forEach(i => { if ((+cur[i] || 0) !== 0) sel.add(i); }); }
    if (k === 'open'){ const keep = [...sel]; sel.clear(); (keep.length ? keep : [...Array(12).keys()]).forEach(i => { if (!isRec(b, i)) sel.add(i); }); }
    return true; }
  return false;
}
function bulkModal(cid, lid, opts = {}){
  const b = B(), cat = findCat(cid), l = findLine(cid, lid); if (!l) return;
  const cur = l.amounts.map(v => +v || 0); cur.from = opts.from != null ? opts.from : 0;
  const sel = new Set(opts.months || []); let op = opts.op || 'set', val = opts.value != null ? opts.value : '';
  const calcNew = () => { const v = parseNum(val); return cur.map((o, i) => !sel.has(i) ? o : op === 'set' ? v : op === 'add' ? o + v : op === 'sub' ? o - v : Math.round(o * (1 + v / 100))); };
  openModal(`<h2>Ret flere måneder</h2><p class="muted" style="margin:0 0 12px">${esc(l.name)} · ${esc(cat.name)} · ${esc(S.year)}</p>
    <div class="row2"><label class="field">Hvad skal ske?<select class="inp" id="bmOp"><option value="set">Sæt beløbet til</option><option value="add">Læg til (+)</option><option value="sub">Træk fra (−)</option><option value="pct">Ændr med procent</option></select></label>
    <label class="field"><span id="bmLbl">Beløb (kr)</span><input class="inp num" id="bmVal" inputmode="decimal" placeholder="0"></label></div>
    <h4 style="margin:14px 0 6px;font-size:13px">Måneder <span class="muted" style="font-weight:400">– ${opts.fromRec ? `kun ${MONL[opts.from]} er valgt. Tryk på de andre måneder, beløbet også skal gælde for.` : 'tryk for at vælge.'} Øverst står budgettet nu, nederst i de valgte måneder det nye beløb, hvis I trykker Anvend.</span></h4>
    <div id="bmPick"></div>
    <p id="bmSum" class="muted" style="margin:6px 0 0"></p>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="bmGo">Anvend</button></div>`, sheet => {
    $('#bmOp').value = op; $('#bmVal').value = val === '' ? '' : (op === 'pct' ? String(val).replace('.', ',') : fmt(parseNum(val)));
    const draw = () => {
      const nw = calcNew(); $('#bmPick').innerHTML = monthPicker(sel, b, cur, nw);
      const before = sum(cur), after = sum(nw), recSel = [...sel].filter(i => isRec(b, i)).length;
      $('#bmLbl').textContent = op === 'pct' ? 'Procent (fx 4,5 eller -10)' : 'Beløb (kr)';
      $('#bmSum').innerHTML = sel.size ? `${sel.size} måned${sel.size > 1 ? 'er' : ''} valgt · årstotal ${kr(before)} → <b>${kr(after)}</b> (${after - before >= 0 ? '+' : ''}${fmt(after - before)})${recSel ? ` · <span class="st-crit">${recSel} afstemt${recSel > 1 ? 'e' : ''} måned${recSel > 1 ? 'er' : ''} – budgettallet gemmes som afvigelse</span>` : ''}` : 'Vælg mindst én måned.';
    };
    sheet.addEventListener('input', e => { if (e.target.id === 'bmVal'){ val = e.target.value; draw(); } });
    sheet.addEventListener('change', e => { if (e.target.id === 'bmOp'){ op = e.target.value; draw(); } else if (e.target.id === 'mpFrom'){ cur.from = +e.target.value; mpHandle('mpSel', {dataset: {k: 'from'}}, sel, b, cur); draw(); } });
    MODAL_ACTS = {
      mpChip(t){ mpHandle('mpChip', t, sel, b, cur); draw(); }, mpSel(t){ mpHandle('mpSel', t, sel, b, cur); draw(); },
      bmGo(){ if (!sel.size || $('#bmVal').value.trim() === ''){ toast('Vælg måneder og skriv et beløb'); return; }
        const nw = calcNew(); let n = 0;
        nw.forEach((v, i) => { if (sel.has(i) && v !== cur[i]){ if (isRec(b, i)) keepPlan(l, i); l.amounts[i] = v; n++; } });
        saveYear(); closeModal(); render(); toast(n ? `${n} måned${n > 1 ? 'er' : ''} opdateret ✓` : 'Ingen ændringer'); }
    };
    draw(); setTimeout(() => $('#bmVal').focus(), 50);
  });
}
function newPostModal(opts = {}){
  const b = B(); const sel = new Set(opts.months || []); const cats = b.categories;
  const defCat = opts.cat || (cats.find(c => /diverse/i.test(c.name)) || cats.find(c => c.type === 'expense') || cats[0]).id;
  let npFrom = opts.months && opts.months.length ? opts.months[0] : 0;
  openModal(`<h2>Ny post${opts.months && opts.months.length === 1 ? ' i ' + MONL[opts.months[0]] : ''}</h2><p class="muted" style="margin:0 0 12px">Fx renter, regulering, tandlæge eller en uforudset regning. Posten kommer med i budget, afstemning og Excel.</p>
    <div class="row2"><label class="field">Kategori<select class="inp" id="npCat">${cats.map(c => `<option value="${c.id}" ${c.id === defCat ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label class="field" id="npKindF">Post<select class="inp" id="npKind"></select></label></div>
    <label class="field" id="npNameF" style="margin-top:10px">Navn på posten<input class="inp" id="npName" placeholder="fx Tandlæge" list="npNames"></label>
    <datalist id="npNames">${['Tandlæge', 'Gebyr', 'Reparation', 'Gave', 'Læge/medicin', 'Børnepasning', 'Ekstra indbetaling'].map(x => `<option value="${x}">`).join('')}</datalist>
    <label class="field" style="margin-top:10px;max-width:220px">Beløb pr. måned (kr)<input class="inp num" id="npAmt" inputmode="decimal" placeholder="0"></label>
    <h4 style="margin:14px 0 6px;font-size:13px">I hvilke måneder?</h4><p class="banner warn" id="npWarn" style="display:none;margin:0 0 6px">Vælg mindst én måned herunder – fx “Hele året” – før posten kan tilføjes.</p><div id="npPick"></div>
    <label class="chk"><input type="checkbox" id="npOne" ${sel.size <= 1 ? 'checked' : ''}><span>Engangspost – tages ikke med, når næste års budget oprettes</span></label>
    <label class="chk"><input type="checkbox" id="npUnb" ${opts.unbudgeted ? 'checked' : ''}><span>Ikke budgetteret – vis beløbet som afvigelse i afstemningen</span></label>
    <label class="field" style="margin-top:8px">Note (valgfri)<input class="inp" id="npNote"></label>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="npGo">Tilføj post</button></div>`, sheet => {
    const draw = () => { $('#npPick').innerHTML = monthPicker(sel, b, null, null, npFrom); };
    const kinds = () => { const cat = findCat($('#npCat').value), opts2 = resetsYearly(cat) ? fixedOptions(cat) : [];
      $('#npKindF').style.display = opts2.length ? '' : 'none';
      $('#npKind').innerHTML = opts2.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('') + '<option value="__custom">Egen tekst…</option>';
      if (opts2.length && opts.kind && opts2.includes(opts.kind)) $('#npKind').value = opts.kind; else $('#npKind').value = opts2.length ? opts2[0] : '__custom';
      kindChanged(); };
    const kindChanged = () => { const custom = $('#npKind').value === '__custom' || $('#npKindF').style.display === 'none';
      $('#npNameF').style.display = custom ? '' : 'none'; $('#npOne').closest('label').style.display = custom ? '' : 'none'; };
    sheet.addEventListener('change', e => { if (e.target.id === 'mpFrom'){ npFrom = +e.target.value; mpHandle('mpSel', {dataset: {k: 'from'}}, sel, b); draw(); } else if (e.target.id === 'npCat') kinds(); else if (e.target.id === 'npKind') kindChanged(); });
    kinds();
    MODAL_ACTS = {
      mpChip(t){ mpHandle('mpChip', t, sel, b); draw(); }, mpSel(t){ mpHandle('mpSel', t, sel, b); draw(); },
      npGo(){ const amt = parseNum($('#npAmt').value), cat = findCat($('#npCat').value), kind = $('#npKindF').style.display === 'none' ? '__custom' : $('#npKind').value;
        if (!sel.size){ const w = $('#npWarn'); w.style.display = ''; w.scrollIntoView({behavior: 'smooth', block: 'center'}); return; }
        if (kind !== '__custom'){
          let fl = cat.lines.find(x => norm(x.name) === norm(kind));
          if (!fl){ fl = {id: uniqueLineId(kind), name: kind, amounts: Array(12).fill(0), keepInReset: true}; cat.lines.push(fl); }
          const unb = $('#npUnb').checked; sel.forEach(i => { if (unb || isRec(b, i)) keepPlan(fl, i); fl.amounts[i] = amt; });
          const nt = $('#npNote').value.trim(); if (nt) fl.note = fl.note ? fl.note + '\n' + nt : nt;
          saveYear(); closeModal(); render(); toast(`${kind}: ${kr(amt)} sat i ${[...sel].sort((a, c) => a - c).map(i => MON[i]).join(', ')} ✓`); return; }
        const name = $('#npName').value.trim(); if (!name){ $('#npName').focus(); return; }
        const l = {id: uniqueLineId(name), name, amounts: Array(12).fill(0)};
        sel.forEach(i => l.amounts[i] = amt);
        if ($('#npOne').checked) l.oneOff = true; const nt = $('#npNote').value.trim(); if (nt) l.note = nt;
        if ($('#npUnb').checked){ l.plan = Array(12).fill(null); sel.forEach(i => l.plan[i] = 0); }
        cat.lines.push(l); saveYear(); closeModal(); render(); toast(`${name} er tilføjet ✓`); }
    };
    draw(); setTimeout(() => ($('#npKindF').style.display === 'none' ? $('#npName') : $('#npAmt')).focus(), 50);
  });
}

/* ---------- KONTOUDTOG (CSV) ---------- */
function decodeText(buf){ let t = new TextDecoder('utf-8').decode(buf); if (t.includes('\uFFFD')) t = new TextDecoder('windows-1252').decode(buf); return t.replace(/^\uFEFF/, ''); }
function parseCSV(text){
  const first = text.split(/\r?\n/).find(x => x.trim()) || '';
  const delim = [';', '\t', ','].map(d => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++){
    const ch = text[i];
    if (q){ if (ch === '"'){ if (text[i + 1] === '"'){ f += '"'; i++; } else q = false; } else f += ch; continue; }
    if (ch === '"') q = true; else if (ch === delim){ row.push(f); f = ''; } else if (ch === '\n' || ch === '\r'){ if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); f = ''; if (row.some(x => x.trim())) rows.push(row); row = []; } else f += ch;
  }
  row.push(f); if (row.some(x => x.trim())) rows.push(row);
  return rows.map(r => r.map(x => x.trim()));
}
function parseDateDk(s){ s = String(s || '').trim(); let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return {y: +m[1], m: +m[2] - 1, d: +m[3]};
  if ((m = s.match(/^(\d{1,2})[.\-\/](\d{1,2})[.\-\/](\d{2,4})/))) return {y: +(m[3].length === 2 ? '20' + m[3] : m[3]), m: +m[2] - 1, d: +m[1]};
  return null; }
function parseAmtDk(s){ s = String(s || '').trim().replace(/\s|kr\.?|dkk/gi, ''); if (!s || !/\d/.test(s)) return NaN;
  const neg = /^-|-$|^\(.*\)$/.test(s); s = s.replace(/[()+\-]/g, '');
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else if (/\.\d{1,2}$/.test(s) && /,/.test(s)) s = s.replace(/,/g, ''); else if (/\.\d{1,2}$/.test(s)) {} else s = s.replace(/[.,]/g, '');
  const n = parseFloat(s); return isFinite(n) ? (neg ? -n : n) : NaN; }
function readStatement(text){
  const rows = parseCSV(text); if (!rows.length) throw new Error('Filen er tom');
  const h = rows[0].map(x => norm(x)); const find = res => { for (const re of res){ const i = h.findIndex(x => re.test(x)); if (i >= 0) return i; } return -1; };
  let iD = find([/^bogf/, /^dato/, /date/, /rentedato/]), iA = find([/^bel(o|oe)b/, /amount/, /^bel/]), iT = find([/^tekst/, /beskrivelse/, /posteringstekst/, /^navn/, /modtager/, /text/, /^tekst/]), iS = find([/^saldo/, /balance/]), start = 1;
  if (iD < 0 || iA < 0){ // ingen overskrift – gæt kolonner
    start = parseDateDk(rows[0][0]) || parseDateDk(rows[0][1]) ? 0 : 1; const sample = rows.slice(start, start + 15), n = rows[start].length;
    const score = (fn) => Array.from({length: n}, (_, c) => sample.filter(r => fn(r[c])).length);
    const ds = score(v => !!parseDateDk(v)); iD = ds.indexOf(Math.max(...ds));
    const nums = score(v => isFinite(parseAmtDk(v)) && !parseDateDk(v)); const negs = score(v => parseAmtDk(v) < 0);
    const numCols = nums.map((v, c) => v >= sample.length * .7 && c !== iD ? c : -1).filter(c => c >= 0);
    iA = numCols.find(c => negs[c] > 0); if (iA == null) iA = numCols[0]; iS = numCols.find(c => c > iA); if (iS == null) iS = -1;
    const lens = Array.from({length: n}, (_, c) => c === iD || numCols.includes(c) ? -1 : sample.reduce((t, r) => t + String(r[c] || '').length, 0)); iT = lens.indexOf(Math.max(...lens));
  }
  if (iD < 0 || iA < 0) throw new Error('Kunne ikke finde dato- og beløbskolonner');
  const tx = [];
  rows.slice(start).forEach((r, k) => { const d = parseDateDk(r[iD]), a = parseAmtDk(r[iA]); if (!d || !isFinite(a)) return; tx.push({k, d, amt: a, text: iT >= 0 ? r[iT] : '', saldo: iS >= 0 ? parseAmtDk(r[iS]) : NaN}); });
  if (!tx.length) throw new Error('Ingen bevægelser fundet');
  return tx;
}
const TX_STOP = new Set(['mobilepay', 'betalingsservice', 'overforsel', 'overfoersel', 'overf', 'fra', 'til', 'kort', 'dankort', 'visa', 'nota', 'den', 'og', 'aps', 'a/s', 'dk', 'bs', 'pbs', 'mastercard', 'nets', 'konto', 'kontonr', 'betaling', 'faktura', 'abonnement', 'abonn', 'for', 'fors', 'forsi', 'forsik', 'forsikr', 'forsikri', 'forsikrin', 'forsikring', 'forsikringer', 'planlagt']);
const txToks = s => norm(s).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !/^\d+$/.test(w) && !TX_STOP.has(w));
const txKey = s => txToks(s).slice(0, 2).join(' ');
const TX_SYN = {faglige: 'kasse', sundheds: 'kasse', sundhedsf: 'kasse', sygeforsikrin: 'sygsikring', sygeforsikring: 'sygsikring', sygeforsikr: 'sygsikring', somm: 'ferie', sommer: 'ferie', sommerferie: 'ferie', vinterferie: 'ferie', eftersk: 'efterskole', hush: 'husholdning', budgetkonto: 'overfoert'};
/* alle budgetposter med point for hvor godt de passer til en bevægelse (tekst, selskab, husket valg, beløb) */
function rankLines(tx, b, m){
  const L = allLines(b), rule = ruleIds(tx.text), tt0 = txToks(tx.text), cand = new Map();
  const tt = tt0.concat(tt0.map(x => TX_SYN[x]).filter(Boolean));
  rule.forEach((id, i) => cand.set(id, i ? 20 : 21)); // det I sidst selv valgte, står først
  const am = (S.rules.amt || {})[amtKey(tx)]; if (am) cand.set(am, 34); // samme tekst og samme beløb som sidst
  for (const {l} of L){ const lt = txToks(l.name + ' ' + ((S.ins.lines || {})[l.id] || {}).provider);
    const hit = tt.filter(x => lt.some(w => x === w || (w.length >= 4 && x.length >= 4 && (x.startsWith(w) || w.startsWith(x) || (x.length >= 5 && w.includes(x)))))).length; if (hit) cand.set(l.id, (cand.get(l.id) || 0) + hit * 3); }
  const out = [];
  for (const [id, sc] of cand){ const hit = findLineIn(b, id); if (!hit) continue; if ((tx.amt > 0) !== (hit.c.type === 'income')) continue;
    const plan = planOf(hit.l, m), diff = Math.abs(Math.abs(tx.amt) - plan); out.push({id, sc: sc + (plan ? Math.max(0, 6 - 6 * diff / Math.max(plan, 1)) : 0), rule: sc >= 20}); }
  out.sort((a, b2) => b2.sc - a.sc);
  if (!out.length){ const ms = L.filter(({l, c}) => (tx.amt > 0) === (c.type === 'income') && planOf(l, m) > 0 && Math.abs(planOf(l, m) - Math.abs(tx.amt)) < 0.5); if (ms.length === 1) out.push({id: ms[0].l.id, sc: 1}); }
  return out;
}
/* husket valg: banken afkorter teksten forskelligt (GJENSIDIGE FO… / FOR… / FORS…), så nøgler med samme begyndelse slås sammen */
function ruleIds(text){ const k = txKey(text), f = k.split(' ')[0], map = S.rules.map || {}, out = new Set(); if (!k) return [];
  for (const [rk, ids] of Object.entries(map)) if (rk === k || (rk.split(' ')[0] === f && (rk.startsWith(k) || k.startsWith(rk)))) ids.forEach(id => out.add(id));
  return [...out]; }
const amtKey = tx => (txToks(tx.text)[0] || '') + '|' + Math.round(Math.abs(tx.amt));
function suggestLine(tx, b, m){ const r = rankLines(tx, b, m); return r.length ? r[0].id : null; }
/* undgå at flere bevægelser automatisk hober sig op på samme post, når de ikke kan være der inden for budgettet */
function spreadSuggestions(rows, b, m){
  for (let pass = 0; pass < 4; pass++){
    const groups = {}; rows.forEach(t => { if (t.sel && t.sel[0] !== '_') (groups[t.sel] = groups[t.sel] || []).push(t); });
    let moved = false;
    for (const [id, g] of Object.entries(groups)){
      if (g.length < 2) continue; const hit = findLineIn(b, id); if (!hit) continue;
      const plan = planOf(hit.l, m), sum = g.reduce((x, t) => x + Math.abs(t.amt), 0); if (plan && sum <= plan * 1.1 + 1) continue;
      const scOf = t => ((t.rank || []).find(r => r.id === id) || {sc: 0}).sc;
      g.sort((a, c) => scOf(c) - scOf(a)); let room = plan ? plan * 1.1 + 1 : 0;
      g.forEach((t, i) => { const fits = i === 0 || Math.abs(t.amt) <= room; if (fits && (i === 0 || plan)){ room -= Math.abs(t.amt); return; }
        if (!t.auto || (t.rank || []).some(r => r.id === id && r.rule)) return;
        const alt = (t.rank || []).find(r => r.id !== id && r.sc >= 3 && !groups[r.id]);
        t.sel = alt ? alt.id : ''; if (alt) groups[alt.id] = [t]; moved = true; });
    }
    if (!moved) break;
  }
}
async function importStatement(file){
  let tx; try { tx = readStatement(decodeText(await file.arrayBuffer())); } catch (e){ toast('Kunne ikke læse kontoudtoget: ' + e.message); return; }
  const b = B(), months = {}; tx.forEach(t => { if (t.d.y === +b.year) months[t.d.m] = (months[t.d.m] || 0) + 1; });
  const ms = Object.keys(months).map(Number).sort((a, b) => a - b);
  if (!ms.length){ toast(`Kontoudtoget indeholder ingen bevægelser fra ${b.year}`); return; }
  let m = ms.includes(curRecMonth(b)) ? curRecMonth(b) : ms[ms.length - 1];
  statementModal(tx, m, ms);
}
/* ---------- SKÆRMBILLEDER FRA NETBANKEN (tekstgenkendelse lokalt i browseren) ---------- */
const OCR_MON = {jan: 0, feb: 1, mar: 2, apr: 3, maj: 4, jun: 5, jul: 6, aug: 7, sep: 8, okt: 9, nov: 10, dec: 11};
const OCR_DATE = /(\d{1,2})\.?\s*(jan|feb|mar|apr|maj|jun|jul|aug|sep|okt|nov|dec)[a-zæøå]*\.?\s*(\d{4})?/i;
const OCR_AMT = /^[^\d+\-−–—]*([-−–—+]*)\s*(\d{1,3}(?:[.\s]\d{3})+|\d+)[,.](\d{2})[^\d]*$/;
const dec2 = v => (+v || 0).toLocaleString('da-DK', {minimumFractionDigits: 2, maximumFractionDigits: 2});
let ocrWorker = null;
async function ocrLoad(status){
  if (ocrWorker) return ocrWorker;
  if (!window.Tesseract) await new Promise((ok, bad) => { const sc = document.createElement('script'); sc.src = 'ocr/tesseract.min.js'; sc.onload = ok; sc.onerror = () => bad(new Error('Kunne ikke hente tekstgenkendelsen')); document.head.appendChild(sc); });
  const abs = f => new URL(f, location.href).href;
  ocrWorker = await window.Tesseract.createWorker('dan', 1, {workerPath: abs('ocr/worker.min.js'), corePath: abs('ocr/'), langPath: abs('ocr'), workerBlobURL: false, gzip: true,
    logger: l => status && l.status && status(l.status === 'recognizing text' ? `Læser tekst… ${Math.round((l.progress || 0) * 100)} %` : 'Henter tekstgenkendelse…')});
  return ocrWorker;
}
function ocrImage(file){ return new Promise((ok, bad) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = () => { URL.revokeObjectURL(u); bad(new Error('Billedet kunne ikke åbnes')); }; im.src = u; }); }
/* læs linjer fra et skærmbillede: hovedlinje = tekst + beløb, underlinje = dato/kategori (+ saldo) */
function parseShot(lines, W, greenAt){
  const y0 = +S.year, out = []; let curDate = null, pend = null, hdrSaldo = null;
  const dateOf = t => { const m = norm(t).replace(/ae/g, 'æ').match(OCR_DATE) || t.match(OCR_DATE); if (m) return {y: m[3] ? +m[3] : y0, m: OCR_MON[m[2].slice(0, 3).toLowerCase()], d: +m[1]}; const n = t.match(/\b(\d{1,2})[.\/-](\d{1,2})(?:[.\/-](\d{2,4}))?\b/); return n && +n[2] >= 1 && +n[2] <= 12 ? {y: n[3] ? +(n[3].length === 2 ? '20' + n[3] : n[3]) : y0, m: +n[2] - 1, d: +n[1]} : null; };
  const amtOf = w => { const t = w.t.replace(/[oO](?=\d)|(?<=\d)[oO]/g, '0'); let m = t.match(OCR_AMT);
    if (!m && /^[-−–+]?\d{3,}[^\d]*$/.test(t) && w.b.x0 > W * .55){ const d = t.replace(/[^\d]/g, ''); m = [t, t.match(/^[-−–+]/) ? t[0] : '', d.slice(0, -2), d.slice(-2)]; }
    return m ? {v: +(m[2].replace(/[.\s]/g, '') + '.' + m[3]), sign: m[1] === '+' ? 1 : m[1] ? -1 : 0, b: w.b} : null; };
  { // saml ord i rækker efter lodret placering (tesseracts egne linjer blander beløb og underlinje)
    const all = []; lines.forEach(l => l.words.forEach(w => { const t = String(w.t || '').trim(); if (t) all.push({t, b: w.b, yc: (w.b.y0 + w.b.y1) / 2}); }));
    const hs = all.map(w => w.b.y1 - w.b.y0).sort((a, b) => a - b), h = hs.length ? hs[Math.floor(hs.length / 2)] : 20, rows = [];
    all.sort((a, b) => a.yc - b.yc).forEach(w => { const r = rows[rows.length - 1]; if (r && Math.abs(w.yc - r.yc) <= h * .55){ r.words.push(w); r.yc = r.words.reduce((t, x) => t + x.yc, 0) / r.words.length; } else rows.push({yc: w.yc, words: [w]}); });
    rows.forEach(r => r.words.sort((a, b) => a.b.x0 - b.b.x0));
    // beløb der står lodret midt på et kort: flyt det op til tekstlinjen uden beløb lige over/under
    const hasAmt = r => r.words.some(w => amtOf(w) && w.b.x1 > W * .5), onlyAmt = r => hasAmt(r) && r.words.every(w => (amtOf(w) && w.b.x1 > W * .5) || w.t.length <= 2);
    const textNoAmt = r => r && !hasAmt(r) && r.words.some(w => /[A-Za-zÆØÅæøå]{3,}/.test(w.t) && w.b.x0 < W * .6);
    for (let i = 0; i < rows.length; i++){ const r = rows[i]; if (!onlyAmt(r)) continue;
      const p = rows[i - 1], n = rows[i + 1], tgt = textNoAmt(p) && r.yc - p.yc < h * 1.6 ? p : textNoAmt(n) && n.yc - r.yc < h * 1.6 ? n : null;
      if (tgt){ tgt.words = tgt.words.concat(r.words).sort((a, b) => a.b.x0 - b.b.x0); rows.splice(i--, 1); } }
    lines = rows;
  }
  const subs = lines.filter(l => l.words.length > 1 && dateOf(l.words.map(w => w.t).join(' ')) && /^[A-Za-zÆØÅæøå]{3,}/.test(l.words[0].t)).map(l => l.words[0].b.x0).sort((a, b) => a - b);
  const textX = subs.length ? subs[Math.floor(subs.length / 2)] - W * .03 : 0;
  lines.forEach(l => {
    const ws = l.words.filter(w => w.t.trim()), txt = ws.map(w => w.t).join(' '); if (!ws.length) return;
    let ai = -1, a = null; for (let i = ws.length - 1; i >= 0; i--){ const x = amtOf(ws[i]); if (x && ws[i].b.x1 > W * .5){ ai = i; a = x; break; } }
    const words = ws.slice(0, ai < 0 ? ws.length : ai).filter(w => w.b.x1 > textX && !(w.t.length === 1 && !/\d/.test(w.t)));
    let text = words.map(w => w.t).join(' ').replace(/[…>»›|—–]+/g, ' ').replace(/\s+[^\sA-Za-zÆØÅæøå0-9]{1,2}$/, '').replace(/\d{6,}/g, '…').replace(/\s{2,}/g, ' ').trim();
    const d = dateOf(txt), isSub = pend && !pend.sub;
    if (d && (isSub || !a) && !/saldo/i.test(txt) && !/^(man|tirs|ons|tors|fre|lør|søn)dag/i.test(txt)){ // underlinje med dato (+ saldo)
      if (isSub){ pend.d = d; pend.sub = true; if (a && !/planlagt/i.test(txt)) pend.saldo = a.v * (a.sign || 1); if (/planlagt/i.test(txt)) pend.planned = true; return; }
    }
    if (d && (/saldo/i.test(txt) || /^(man|tirs|ons|tors|fre|lør|søn)dag/i.test(txt) || !a)){ curDate = d; pend = null; hdrSaldo = /saldo/i.test(txt) && a ? a.v * (a.sign || 1) : null; return; }
    if (!a){ if (isSub && /[A-Za-zÆØÅæøå]{3,}/.test(text)) pend.sub = true; return; }
    if (!/[A-Za-zÆØÅæøå]{2,}/.test(text)) return;
    if (/^(januar|februar|marts|april|maj|juni|juli|august|september|oktober|november|december)( \d{4})?$/i.test(text) || /^(i alt|total|saldo|disponibel)\b/i.test(text)) { pend = null; return; }
    const g = greenAt ? greenAt(a.b) : 0;
    pend = {text, abs: a.v, sign: a.sign, green: g > .25, d: curDate, saldo: hdrSaldo != null ? hdrSaldo : NaN, sub: false};
    hdrSaldo = null; out.push(pend);
  });
  const anyGreen = out.some(t => t.green), anyMinus = out.some(t => t.sign < 0);
  out.forEach(t => { t.amt = t.abs * (t.sign > 0 || t.green ? 1 : t.sign < 0 ? -1 : anyGreen || !anyMinus ? -1 : 1); });
  return out;
}
/* "Flere billeder" blev fortrudt eller kunne ikke læses: vis de linjer, der allerede er læst og rettet */
document.addEventListener('cancel', e => { if (e.target && e.target.id === 'shotIn') shotBack(); }, true);
function shotBack(){ const k = window.__shotKeep; window.__shotKeep = null; if (k && k.length) setTimeout(() => shotsToStatement(k), 50); }
async function importShots(files){
  const b = B(), m0 = curRecMonth(b);
  openModal(`<h2>Læser skærmbillede${files.length > 1 ? 'r' : ''}</h2><p class="muted" id="ocrSt">Henter tekstgenkendelse… (første gang ca. 10 MB, derefter husker telefonen den)</p><p class="muted" style="font-size:12.5px">Billederne bliver læst her på din egen telefon/computer og sendes ikke nogen steder hen.</p>`);
  const st = t => { const e = $('#ocrSt'); if (e) e.textContent = t; };
  let all = [];
  try {
    const w = await ocrLoad(st);
    for (const [fi, f] of files.entries()){
      st(`Læser billede ${fi + 1} af ${files.length}…`);
      const im = await ocrImage(f), sc = Math.min(3, Math.max(1, 900 / im.naturalWidth)), cv = document.createElement('canvas');
      cv.width = Math.round(im.naturalWidth * sc); cv.height = Math.round(im.naturalHeight * sc);
      const cx = cv.getContext('2d', {willReadFrequently: true}); cx.imageSmoothingQuality = 'high'; cx.drawImage(im, 0, 0, cv.width, cv.height);
      const {data} = await w.recognize(cv, {}, {blocks: true});
      const lines = []; (data.blocks || []).forEach(bl => bl.paragraphs.forEach(p => p.lines.forEach(l => lines.push({words: l.words.map(x => ({t: x.text, b: x.bbox}))}))));
      const px = cx.getImageData(0, 0, cv.width, cv.height).data;
      const greenAt = bb => { let n = 0, g = 0; for (let y = bb.y0; y < bb.y1; y += 2) for (let x = bb.x0; x < bb.x1; x += 2){ const i = (y * cv.width + x) * 4; n++; if (px[i + 1] > px[i] + 30 && px[i + 1] > px[i + 2] + 15) g++; } return n ? g / n : 0; };
      all = all.concat(parseShot(lines, cv.width, greenAt));
    }
  } catch (e){ closeModal(); toast('Kunne ikke læse billedet: ' + (e && e.message || e)); shotBack(); return; }
  const seen = new Set(); all = all.filter(t => { const k = [t.text, t.amt, t.d ? t.d.m + '-' + t.d.d : '', isFinite(t.saldo) ? t.saldo : ''].join('|'); if (seen.has(k)) return false; seen.add(k); return true; });
  all.forEach(t => { if (!t.d) t.d = {y: +b.year, m: m0, d: 1}; });
  if (window.__shotKeep){ all = window.__shotKeep.concat(all.filter(t => !window.__shotKeep.some(k => k.text === t.text && (k.amt0 != null ? k.amt0 : k.amt) === Math.round(t.amt * 100) / 100 && k.d.m === t.d.m && k.d.d === t.d.d))); window.__shotKeep = null; }
  if (!all.length){ closeModal(); toast('Fandt ingen beløb i billedet – prøv et skarpere skærmbillede'); return; }
  shotsToStatement(all);
}
/* faktisk beløb ≠ budget på en fast post: skal de kommende måneder med samme budgetbeløb også rettes? */
const futSeen = new Set();
function offerFuture(b, m, only, probe){
  const list = [];
  b.categories.forEach(c => c.lines.forEach(l => { if (only && !only.has(l.id)) return; const p = planOf(l, m), v = +l.amounts[m] || 0; if (!p || !v || p === v) return;
    const key = `${b.year}|${m}|${l.id}|${v}`; if (futSeen.has(key)) return;
    const ms = []; for (let k = m + 1; k < 12; k++) if (!isRec(b, k) && (+l.amounts[k] || 0) === p) ms.push(k);
    // samme ekstra i samme måned sidste år (fx årlig afgift på hus/indbo i januar) = engangsbeløb, ikke en ny pris
    const py = S.years[String(+b.year - 1)], ph = py && (findLineIn(py, l.id) || allLines(py).find(x => norm(x.l.name) === norm(l.name)));
    const pe = ph && m < 11 ? (+ph.l.amounts[m] || 0) - (+ph.l.amounts[m + 1] || 0) : 0, once = pe > 0 && v > p && Math.abs(pe - (v - p)) <= Math.max(10, .3 * (v - p));
    if (ms.length) list.push({c, l, p, v, ms, key, once, pe}); }));
  if (!list.length || probe) return !!list.length;
  openModal(`<h2>Nye priser?</h2><p class="muted" style="margin:0 0 10px;font-size:13px">Disse poster blev trukket med et andet beløb end budgetteret i ${MONL[m]}. Intet er valgt på forhånd. Sæt hak ved dem, hvor de kommende betalinger også får den nye pris. Variable poster (fx benzin) skal normalt ikke rettes.</p>
    ${list.map((x, i) => `<label class="chk" style="align-items:flex-start"><input type="checkbox" data-fut="${i}"><span><b>${esc(x.l.name)}</b>: ${fmt(x.p)} → ${fmt(x.v)} kr <span class="muted">(${x.ms.length} kommende betaling${x.ms.length > 1 ? 'er' : ''}: ${x.ms.map(k => MON[k]).join(', ')})</span>${x.once ? `<br><span class="muted" style="font-size:12.5px">⚠ Også +${fmt(x.pe)} kr i ${MONL[m]} ${+b.year - 1} – sandsynligvis en årlig afgift eller et gebyr, ikke en ny pris</span>` : ''}</span></label>`).join('')}
    <div class="acts"><span class="sp"></span><button class="btn" data-act="futNo">Nej tak</button><button class="btn primary" data-act="futGo">Ret valgte</button></div>`, sheet => {
    MODAL_ACTS = {
      futNo(){ list.forEach(x => futSeen.add(x.key)); closeModal(); setTimeout(() => { if (deficitAdvice(b)) raiseModal(); }, 300); },
      futGo(){ let n = 0, lines = 0; list.forEach((x, i) => { futSeen.add(x.key); const cb = sheet.querySelector(`[data-fut="${i}"]`); if (!cb || !cb.checked) return; lines++; x.ms.forEach(k => { x.l.amounts[k] = x.v; n++; }); });
        closeModal(); if (n){ saveYear(); render(); toast(`${lines} post${lines > 1 ? 'er' : ''} rettet i ${n} kommende måned${n > 1 ? 'er' : ''}`); } setTimeout(() => { if (deficitAdvice(b)) raiseModal(); }, 300); }
    };
  });
  return true;
}
function shotsToStatement(all){
  const b = B(), tx = all.map((r, k) => Object.assign(r, {k, amt: Math.round(r.amt * 100) / 100})); tx.forEach(t => { if (t.amt0 == null) t.amt0 = t.amt; });
  const yr = tx.filter(t => t.d.y === +b.year); if (!yr.length){ toast(`Ingen linjer fra ${b.year} i billedet`); return; }
  const cnt = {}; yr.forEach(t => { if (!t.del) cnt[t.d.m] = (cnt[t.d.m] || 0) + 1; }); const ms = Object.keys(cnt).map(Number).sort((x, y) => x - y);
  const m = ms.includes(curRecMonth(b)) ? curRecMonth(b) : ms.reduce((x, y) => cnt[y] > cnt[x] ? y : x, ms[0]);
  closeModal(); statementModal(tx, m, ms, true);
}
/* Bevægelser, der tidligere er lagt ind i måneden (kun dag og beløb), så to kontoudtog for samme måned lægges sammen i stedet for at overskrive hinanden.
   Har I selv skrevet et andet beløb, beholdes det, medmindre I sætter hak. */
const impKey = (d, amt) => d + '|' + (+amt || 0).toFixed(2);
function stmtPlan(b, m, rows){
  const prev = (b.imp || {})[m] || {}, left = {}, lines = {}, gone = new Set();
  rows.forEach(t => { if (!t.del && t.sel){ const k = impKey(t.d.d, t.amt); left[k] = (left[k] || 0) + 1; } });
  for (const [id, es] of Object.entries(prev)){ const keep = es.filter(e => { const k = impKey(e[0], e[1]); if (left[k] > 0){ left[k]--; return false; } return true; }); if (keep.length !== es.length) gone.add(id); if (keep.length) lines[id] = {old: keep, now: []}; }
  rows.forEach(t => { if (!t.del && t.sel && t.sel[0] !== '_') (lines[t.sel] = lines[t.sel] || {old: [], now: []}).now.push([t.d.d, t.amt]); });
  gone.forEach(id => { if (!lines[id]) lines[id] = {old: [], now: [], none: true}; });
  const out = [];
  for (const [id, x] of Object.entries(lines)){ const hit = findLineIn(b, id); if (!hit) continue; const sg = hit.c.type === 'income' ? 1 : -1, tot = a => whole(sg * a.reduce((t, e) => t + e[1], 0));
    const cur = +hit.l.amounts[m] || 0, plan = planOf(hit.l, m), was = prev[id] ? tot(prev[id]) : null, v = x.none ? plan : tot(x.old.concat(x.now));
    if (!x.now.length && !gone.has(id)) continue;
    out.push({id, l: hit.l, v, cur, oldV: x.old.length ? tot(x.old) : 0, nowV: tot(x.now), es: x.old.concat(x.now), own: cur !== 0 && cur !== v && cur !== plan && cur !== was}); }
  return out;
}
function statementModal(tx, m, ms, ed){
  const b = B(); const asc = tx.length > 1 && (tx[0].d.y * 400 + tx[0].d.m * 32 + tx[0].d.d) <= (tx[tx.length - 1].d.y * 400 + tx[tx.length - 1].d.m * 32 + tx[tx.length - 1].d.d);
  let rows = tx.filter(t => t.d.y === +b.year && t.d.m === m);
  let fresh = false; rows.forEach(t => { if (t.sel === undefined){ t.rank = rankLines(t, b, m); t.sel = t.rank.length ? t.rank[0].id : ''; t.auto = true; fresh = true; } });
  if (fresh){ // samme banktekst til flere poster (fx Andel Energi: el og opladning): fordel efter beløbsrækkefølgen fra sidst
    const ord = S.rules.order || {}, byKey = {}; rows.forEach(t => { if (t.auto && !t.del){ const k = txKey(t.text); if (ord[k]) (byKey[k] = byKey[k] || []).push(t); } });
    for (const [k, g] of Object.entries(byKey)) if (g.length === ord[k].length && ord[k].every(id => findLineIn(b, id))){ g.sort((x, y) => Math.abs(y.amt) - Math.abs(x.amt)).forEach((t, i) => { t.sel = ord[k][i]; t.rank = [{id: ord[k][i], sc: 40, rule: true}].concat(t.rank || []); }); }
    spreadSuggestions(rows, b, m); }
  const opts = sel => `<option value="" ${!sel ? 'selected' : ''}>— Vælg post —</option><option value="__ign" ${sel === '__ign' ? 'selected' : ''}>Ignorér (fx overførsel mellem egne konti)</option><option value="__new" ${sel === '__new' ? 'selected' : ''}>+ Opret ny post</option>${b.categories.map(c => `<optgroup label="${esc(c.name)}">${c.lines.map(l => `<option value="${l.id}" ${sel === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</optgroup>`).join('')}`;
  const saldoRow = (() => { const s = rows.filter(t => isFinite(t.saldo)); if (!s.length) return null; const sorted = s.slice().sort((a, b2) => (a.d.d - b2.d.d) || (asc ? a.k - b2.k : b2.k - a.k)); const e = sorted[sorted.length - 1]; return {v: e.saldo, d: e.d.d}; })();
  const ownBank = b.bank && b.bank[m] != null ? b.bank[m] : null, notOver = new Date() < lastBankDay(+b.year, m), take = new Set();
  openModal(`<h2>Kontoudtog – ${MONL[m]} ${esc(S.year)}</h2>
    <div class="inline" style="margin:4px 0 10px"><label class="field" style="max-width:180px">Måned<select class="inp" id="stM">${ms.map(x => `<option value="${x}" ${x === m ? 'selected' : ''}>${MONL[x]}</option>`).join('')}</select></label>
    <p class="muted" style="margin:0;font-size:13px;flex:1 1 ${ed ? '100%' : '0'}">${ed ? `${rows.filter(t => !t.del).length} bevægelser læst fra skærmbilledet. <b>Vælg posten i listen</b> – appen har foreslået de fleste ud fra tekst, selskab og beløb. Ret kun beløb eller +/−, hvis noget er læst forkert.${rows.some(t => t.planned && !t.del) ? ' Nogle er <b>planlagte</b> betalinger, der ikke er gået igennem endnu.' : ''}` : `${rows.length} bevægelser. Appen har foreslået en post til hver bevægelse ud fra tekst, selskab og beløb. Ret dem, der er forkerte – valgene huskes til næste gang.`}</p></div>
    ${ed ? `<div class="srl">${rows.map((t, i) => t.del ? '' : `<div class="stc ${!t.sel ? 'unset' : t.sel === '__ign' ? 'ign' : ''}" data-txr="${i}"><div class="stt"><b>${esc(t.text)}</b> <span class="muted">${t.d.d}/${t.d.m + 1}${t.planned ? ' · planlagt' : ''}</span></div>
      <select class="inp" data-tx="${i}" aria-label="Post for ${esc(t.text)}">${opts(t.sel)}</select>
      <button class="btn small srs" data-act="stSign" data-i="${i}" aria-label="Skift mellem ind og ud">${t.amt < 0 ? '−' : '+'}</button><input class="inp num" data-sa="${i}" inputmode="decimal" value="${dec2(Math.abs(t.amt))}" aria-label="Beløb"><button class="btn ghost small" data-act="stDel" data-i="${i}" aria-label="Fjern linje">✕</button></div>`).join('')}</div>`
    : `<div class="tscroll" style="max-height:52vh;overflow:auto"><table class="tx"><thead><tr><th class="hide-s">Dato</th><th>Tekst</th><th style="text-align:right">Beløb</th><th>Post</th></tr></thead><tbody>
    ${rows.map((t, i) => `<tr class="${!t.sel ? 'unset' : t.sel === '__ign' ? 'ign' : ''}" data-txr="${i}"><td class="hide-s">${t.d.d}/${t.d.m + 1}</td><td>${esc(t.text)}</td><td class="amt ${t.amt < 0 ? '' : 'st-good'}">${t.amt < 0 ? '' : '+'}${fmt(t.amt)}</td><td><select data-tx="${i}" aria-label="Post for ${esc(t.text)}">${opts(t.sel)}</select></td></tr>`).join('')}
    </tbody></table></div>`}
    <p id="stSum" style="margin:10px 0 4px;font-size:13.5px"></p><div id="stOwn"></div>
    <label class="chk"><input type="checkbox" id="stZero"><span>Sæt budgetposter uden bevægelse i ${MONL[m]} til 0 (de blev ikke betalt). Beløb, I selv har rettet, bliver stående</span></label>
    ${saldoRow != null ? `<label class="chk"><input type="checkbox" id="stSaldo"${!notOver && (ownBank == null || ownBank === whole(saldoRow.v)) ? ' checked' : ''}><span>Brug saldoen fra kontoudtoget (${kr(saldoRow.v)} den ${saldoRow.d}/${m + 1}) som banksaldo ultimo ${MONL[m]}${ownBank != null && ownBank !== whole(saldoRow.v) ? ` <span class="st-warn" style="font-size:12.5px">– I har selv skrevet ${kr(ownBank)}</span>` : notOver ? ` <span class="muted" style="font-size:12.5px">– ${MONL[m]} er ikke slut endnu</span>` : ''}</span></label>` : ''}
    <label class="chk"><input type="checkbox" id="stMark"><span>Markér ${MONL[m]} som afstemt bagefter${new Date() < lastBankDay(+b.year, m) ? ` <span class="muted" style="font-size:12.5px">– ${MONL[m]} er ikke slut endnu, så vent hellere</span>` : ''}</span></label>
    <div class="acts">${ed ? '<button class="btn small" data-act="stMore">📷 Flere billeder</button>' : ''}<span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="stGo">Opdatér afstemningen</button></div>`, sheet => {
    const sums = () => { const per = {}; let un = 0, unN = 0; rows.forEach(t => { if (t.del) return; if (!t.sel){ un += t.amt; unN++; return; } if (t.sel === '__ign') return; const key = t.sel === '__new' ? '__new:' + t.text : t.sel; per[key] = (per[key] || 0) + t.amt; }); return {per, un, unN}; };
    const draw = () => { const {per, un, unN} = sums(); const n = Object.keys(per).length; $('#stSum').innerHTML = `${n} post${n !== 1 ? 'er' : ''} opdateres. ${unN ? `<span class="st-crit">${unN} bevægelse${unN > 1 ? 'r' : ''} mangler en post (${fmt(un)} kr)</span>` : '<span class="st-good">✓ Alle bevægelser er fordelt</span>'}`;
      const grp = {}; rows.forEach(t => { if (t.sel && t.sel[0] !== '_') (grp[t.sel] = grp[t.sel] || []).push(t); });
      const multi = Object.entries(grp).filter(([, g]) => g.length > 1).map(([id, g]) => { const h = findLineIn(b, id); if (!h) return ''; const sum = g.reduce((x, t) => x + Math.abs(t.amt), 0), plan = planOf(h.l, m), over = plan && sum > plan * 1.1 + 1;
        return `<li class="${over ? 'st-warn' : ''}"><b>${esc(h.l.name)}</b> får ${g.length} bevægelser lagt sammen: ${g.map(t => esc(t.text)).join(' + ')} = ${fmt(sum)} kr${plan ? ` (budget ${fmt(plan)} kr)` : ''}${over ? ' – tjek at det er rigtigt' : ''}</li>`; }).join('');
      const pl = stmtPlan(b, m, rows), own = pl.filter(x => x.own), add = pl.filter(x => x.oldV && x.nowV && !x.own);
      if (add.length) $('#stSum').innerHTML += `<ul style="margin:6px 0 0;padding-left:18px;font-size:12.5px">${add.map(x => `<li><b>${esc(x.l.name)}</b>: ${fmt(x.oldV)} fra tidligere + ${fmt(x.nowV)} nu = ${fmt(x.v)} kr</li>`).join('')}</ul>`;
      $('#stOwn').innerHTML = own.length ? `<div class="banner warn" style="margin:8px 0;display:block"><b>I har selv rettet ${own.length === 1 ? 'dette beløb' : 'disse beløb'}</b> – ${own.length === 1 ? 'det' : 'de'} beholdes, medmindre I sætter hak:${own.map(x => `<label class="chk"><input type="checkbox" data-own="${esc(x.id)}" ${take.has(x.id) ? 'checked' : ''}><span>Ret ${esc(x.l.name)} fra ${fmt(x.cur)} til ${fmt(x.v)} kr</span></label>`).join('')}</div>` : '';
      if (multi) $('#stSum').innerHTML += `<ul style="margin:6px 0 0;padding-left:18px;font-size:12.5px">${multi}</ul>`; };
    sheet.addEventListener('change', e => { const t = e.target;
      if (t.dataset.own != null){ t.checked ? take.add(t.dataset.own) : take.delete(t.dataset.own); return; }
      if (t.dataset.tx != null){ const r = rows[+t.dataset.tx]; r.sel = t.value; r.auto = false; const tr = t.closest('[data-txr]'); tr.classList.toggle('unset', !r.sel); tr.classList.toggle('ign', r.sel === '__ign');
        if (r.sel && r.sel[0] !== '_'){ const k = txKey(r.text); rows.forEach((o, j) => { if (j !== +t.dataset.tx && !o.sel && !o.del && txKey(o.text) === k && k){ o.sel = r.sel; const s2 = sheet.querySelector(`[data-tx="${j}"]`); if (s2){ s2.value = r.sel; s2.closest('[data-txr]').classList.remove('unset', 'ign'); } } }); }
        draw(); }
      if (t.id === 'stM'){ closeModal(); statementModal(tx, +t.value, ms, ed); } });
    sheet.addEventListener('input', e => { const t = e.target; if (t.dataset.sa == null) return; const r = rows[+t.dataset.sa], v = parseAmtDk(t.value); if (isFinite(v) && v){ r.amt = Math.abs(v) * (r.amt < 0 ? -1 : 1); draw(); } });
    draw();
    MODAL_ACTS = {
      stSign(t){ const r = rows[+t.dataset.i]; r.amt = -r.amt; t.textContent = r.amt < 0 ? '−' : '+'; draw(); },
      stDel(t){ const r = rows[+t.dataset.i]; r.del = true; const c = t.closest('[data-txr]'); if (c) c.remove(); draw(); },
      stMore(){ window.__shotKeep = tx.slice(); closeModal(); $('#shotIn').click(); },
      stGo(){
      const {per} = sums(); const newRules = Object.assign({}, S.rules.map || {}); let changed = 0, created = 0, kept = 0;
      const touched = new Set(), imp = Object.assign({}, (b.imp || {})[m]), zeroOk = l => !imp[l.id] && (+l.amounts[m] || 0) === planOf(l, m), pl = stmtPlan(b, m, rows);
      for (const [key, total] of Object.entries(per)){
        if (key.startsWith('__new:')){ const text = key.slice(6), isInc = total > 0; const cat = isInc ? b.categories.find(c => c.type === 'income') : (b.categories.find(c => /diverse/i.test(c.name)) || b.categories.filter(c => c.type === 'expense').pop());
          const name = text.replace(/\s{2,}/g, ' ').slice(0, 40) || 'Ny post'; const l = {id: uniqueLineId(name), name, amounts: Array(12).fill(0), oneOff: true, plan: Array(12).fill(null)}; l.plan[m] = 0; l.amounts[m] = whole(Math.abs(total)); cat.lines.push(l); created++;
          imp[l.id] = rows.filter(t => !t.del && t.sel === '__new' && t.text === text).map(t => [t.d.d, t.amt]); touched.add(l.id); }
      }
      for (const x of pl){ touched.add(x.id); if (x.es.length) imp[x.id] = x.es; else delete imp[x.id];
        if (x.own && !take.has(x.id)){ kept++; continue; }
        if (x.cur !== x.v){ keepPlan(x.l, m); x.l.amounts[m] = x.v; changed++; } }
      b.imp = Object.assign({}, b.imp, {[m]: imp});
      if ($('#stZero').checked) b.categories.forEach(c => c.lines.forEach(l => { if (!touched.has(l.id) && zeroOk(l) && (+l.amounts[m] || 0) !== 0 && !rows.some(t => t.sel === l.id)){ keepPlan(l, m); l.amounts[m] = 0; changed++; } }));
      const newAmt = Object.assign({}, S.rules.amt || {});
      rows.forEach(t => { if (t.sel && t.sel[0] !== '_'){ const k = txKey(t.text); if (k){ const arr = newRules[k] || []; if (t.auto === false) newRules[k] = [t.sel].concat(arr.filter(x => x !== t.sel)); else if (!arr.includes(t.sel)) newRules[k] = arr.concat(t.sel); } if (txToks(t.text)[0]) newAmt[amtKey(t)] = t.sel; } });
      const newOrd = Object.assign({}, S.rules.order || {}), kg = {};
      rows.forEach(t => { if (!t.del && t.sel && t.sel[0] !== '_'){ const k = txKey(t.text); if (k) (kg[k] = kg[k] || []).push(t); } });
      for (const [k, g] of Object.entries(kg)){ if (g.length > 1 && new Set(g.map(t => t.sel)).size > 1) newOrd[k] = g.slice().sort((x, y) => Math.abs(y.amt) - Math.abs(x.amt)).map(t => t.sel); else if (g.length > 1) delete newOrd[k]; }
      S.rules = Object.assign({}, S.rules, {map: newRules, amt: newAmt, order: newOrd}); saveRules();
      const sEl = $('#stSaldo'); if (sEl && sEl.checked && saldoRow != null){ b.bank = b.bank || {}; b.bank[m] = whole(saldoRow.v); }
      if ($('#stMark').checked){ b.rec = b.rec || Array(12).fill(false); b.rec[m] = true; const d = new Date(); b.reconciled = d.getDate() + '. ' + MONL[d.getMonth()] + ' ' + d.getFullYear(); }
      saveYear(); S.recMonth = m; closeModal(); S.tab = 'afstem'; history.replaceState(null, '', '#afstem'); render();
      toast(`${changed} post${changed !== 1 ? 'er' : ''} opdateret${created ? `, ${created} ny${created > 1 ? 'e' : ''}` : ''}${kept ? ` · ${kept} af jeres egne beløb beholdt` : ''} ✓`);
      setTimeout(() => { if (isRec(b, m)) recBriefModal(b, m, touched); else offerFuture(b, m, touched); }, 400);
    } };
  }, true);
}

/* ---------- OPSPARINGSMÅL ---------- */
function monthlyOf(id, y, m){ const by = S.years[String(y)], hit = by && findLineIn(by, id); if (hit) return +hit.l.amounts[m] || 0; const cur = findLineIn(B(), id); return cur ? sum(cur.l.amounts) / 12 : 0; }
function goalStatus(id, g){
  const now = new Date(), ny = now.getFullYear(), nm = now.getMonth(); let [y, m] = String(g.asOf || '').split('-').map(Number); if (!y){ y = ny; m = nm + 1; } m -= 1;
  let bal = +g.balance || 0; m++; if (m > 11){ m = 0; y++; }
  while (y < ny || (y === ny && m < nm)){ bal += monthlyOf(id, y, m); m++; if (m > 11){ m = 0; y++; } }
  const [dy, dm] = String(g.deadline || '').split('-').map(Number); const left = dy ? Math.max(0, (dy - ny) * 12 + (dm - 1 - nm) + 1) : 0;
  let proj = bal; y = ny; m = nm; for (let i = 0; i < left; i++){ proj += monthlyOf(id, y, m); m++; if (m > 11){ m = 0; y++; } }
  const hit = findLineIn(B(), id), cur = hit ? sum(hit.l.amounts) / 12 : 0, need = left ? Math.max(0, (g.target - bal) / left) : 0;
  return {bal, proj, left, need, cur, pct: g.target ? Math.max(0, Math.min(100, bal / g.target * 100)) : 0, ok: proj >= g.target};
}
function goalsHtml(b){
  const lines = allLines(b, (l, c) => c.type === 'savings' && sum(l.amounts) > 0); if (!lines.length) return '';
  const fmtYM = s => { const [y, m] = String(s || '').split('-').map(Number); return y ? MONL[m - 1] + ' ' + y : ''; };
  return `<div class="card" id="goalsCard"><h2>Opsparingsmål</h2>${lines.map(({l}) => { const g = (S.goals.items || {})[l.id];
    if (!g) return `<div class="goal" style="display:flex;align-items:center;gap:10px"><span style="flex:1"><b>${esc(l.name)}</b><span class="muted" style="font-size:13px"> · ${kr(sum(l.amounts) / 12)}/md</span></span><button class="btn small" data-act="goalEdit" data-l="${l.id}">Sæt mål</button></div>`;
    const st = goalStatus(l.id, g);
    return `<div class="goal"><div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap"><b style="flex:1">${esc(g.name || l.name)}</b><span class="num">${kr(st.bal)} <span class="muted">af ${kr(g.target)}</span></span><button class="btn ghost small" data-act="goalEdit" data-l="${l.id}">Ret</button></div>
      <div class="meter" role="img" aria-label="${Math.round(st.pct)} procent af målet"><i style="width:${st.pct.toFixed(1)}%"></i></div>
      <div class="muted" style="font-size:13px">${Math.round(st.pct)} % · mål ${fmtYM(g.deadline)} · I sparer ${kr(st.cur)}/md · ${st.ok ? `<span class="st-good">✓ på sporet – forventet ${kr(st.proj)}</span>` : `<span class="st-crit">⚠ kræver ${kr(st.need)}/md for at nå målet</span>`}</div></div>`; }).join('')}</div>`;
}
function goalModal(id){
  const hit = findLineIn(B(), id); if (!hit) return; const g = (S.goals.items || {})[id] || {}; const now = new Date();
  const [dy, dm] = String(g.deadline || '').split('-').map(Number);
  openModal(`<h2>Opsparingsmål</h2><p class="muted" style="margin:0 0 12px">${esc(hit.l.name)} · I overfører ${kr(sum(hit.l.amounts) / 12)}/md i snit</p>
    <label class="field">Navn på målet<input class="inp" id="glName" value="${esc(g.name || hit.l.name.replace(/^overført til\s*/i, '').replace(/^./, c => c.toUpperCase()))}"></label>
    <div class="row2" style="margin-top:10px"><label class="field">Målbeløb (kr)<input class="inp num" id="glT" inputmode="decimal" value="${g.target ? fmt(g.target) : ''}"></label>
    <label class="field">Saldo på kontoen i dag (kr)<input class="inp num" id="glB" inputmode="decimal" value="${g.balance != null ? fmt(goalStatus(id, g).bal) : ''}"></label></div>
    <div class="row2" style="margin-top:10px"><label class="field">Målet skal nås<select class="inp" id="glM">${MONL.map((x, i) => `<option value="${i + 1}" ${(dm || 6) === i + 1 ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <label class="field">År<input class="inp num" id="glY" inputmode="numeric" value="${dy || now.getFullYear() + 1}"></label></div>
    <p class="muted" style="font-size:12.5px;margin:8px 0 0">Appen lægger budgettets overførsler til saldoen hver måned, så I kun behøver at rette saldoen engang imellem.</p>
    <div class="acts">${g.target ? '<button class="btn danger" data-act="glDel">Fjern mål</button>' : ''}<span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="glGo">Gem</button></div>`, () => {
    MODAL_ACTS = {
      glDel(){ delete S.goals.items[id]; saveGoals(); closeModal(); render(); },
      glGo(){ const t = parseNum($('#glT').value); if (!t){ $('#glT').focus(); return; }
        S.goals.items = S.goals.items || {}; S.goals.items[id] = {name: $('#glName').value.trim(), target: t, balance: parseNum($('#glB').value), asOf: now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0'), deadline: (+$('#glY').value || now.getFullYear() + 1) + '-' + String($('#glM').value).padStart(2, '0')};
        saveGoals(); closeModal(); render(); }
    };
  });
}

/* ---------- DOKUMENTER ---------- */
const DOC_TYPES = {pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', csv: 'text/csv', txt: 'text/plain', json: 'application/json', md: 'text/markdown'};
// Dokumenter, hvor hver voksen har sit eget (skat og PensionsInfo) – så skal der uploades et for hver.
const BOTH_RE = /^(skat|pension)-\d{4}$/;
function adults(){ const a = String(S.hh.names || '').split(/\s+og\s+|\s*&\s*|\s*,\s*/).map(x => x.trim().split(/\s+/)[0]).filter(Boolean); return a.length >= 2 ? a.slice(0, 2) : ['Person 1', 'Person 2']; }
function whoCover(docs){ const A = adults(); let free = docs.filter(d => !d.who || !A.includes(d.who)).length; return A.map(p => docs.some(d => d.who === p) || (free > 0 && free-- > 0)); }
function whoMissing(docs){ const c = whoCover(docs); return adults().filter((p, i) => !c[i]); }
const upBtn = (lid, who, primary, txt, kind) => `<label class="btn small${primary ? ' primary' : ''}" style="margin-top:4px">📎 ${esc(txt || (who ? who : 'Vedhæft fil'))}<input type="file" class="sr" data-docup="${esc(lid)}"${who ? ` data-who="${esc(who)}"` : ''}${kind ? ` data-kind="${esc(kind)}"` : ''} accept="application/pdf,image/*,text/csv,text/plain,.pdf,.png,.jpg,.jpeg,.gif,.webp,.csv,.txt,.json,.md"></label>`;
/* ---------- HVILKE DOKUMENTER SKAL BRUGES PÅ EN FORSIKRING ----------
   Ved hver fornyelse: ny police (pris og dækning) og betalingsoversigt (beløb måned for måned). Betingelser kun ved nye vilkår.
   insurance/meta.lines[id].plan = {period: 'ÅÅÅÅ-MM' (periodens første måned), per, first, date} skrives, når Claude har læst en betalingsoversigt. */
const INS_LEAD = 40, INS_BACK = 75, INS_DOCS = [['police', 'Police', 'pris og dækning for det nye år'], ['plan', 'Betalingsoversigt', 'beløbet måned for måned, også årlige afgifter (“Opkrævning – Betalingsplan”)']];
const insDocName = k => (INS_DOCS.find(x => x[0] === k) || [0, k])[1].toLowerCase();
function insDocKind(d){ if (d.kind) return d.kind; const r = ((S.papers || {}).read || {})[d.id], t = (r && r.kind || '') + ' ' + (d.name || '');
  return /betalings(oversigt|plan)|opkr(æ|ae)vning/i.test(t) ? 'plan' : /betingelse|vilk(å|aa)r/i.test(t) ? 'terms' : /police/i.test(t) ? 'police' : ''; }
// Den periode, der skal være papirer på nu: den næste fornyelse, når papirerne er på vej – ellers den, der løber.
function insPeriod(m, now = new Date()){ const nx = nextRenewal(m); if (!nx) return null; return now >= new Date(nx - INS_LEAD * 864e5) ? nx : new Date(nx.getFullYear() - 1, nx.getMonth(), 1); }
function insMissing(lid, rd){ const m = (S.ins.lines || {})[lid] || {}, since = isoD(new Date(rd - INS_BACK * 864e5)), till = isoD(new Date(+rd + 300 * 864e5)), k = ymKey(rd.getFullYear(), rd.getMonth());
  const has = ((S.docs.lines || {})[lid] || []).filter(d => String(d.date || '') >= since && String(d.date || '') < till).map(insDocKind); if (m.plan && m.plan.period === k) has.push('plan');
  return INS_DOCS.map(x => x[0]).filter(x => !has.includes(x)); }
function insDocBox(lid){
  const m = (S.ins.lines || {})[lid]; if (!m || !m.renewal) return ''; const hit = findLineIn(remBudget(), lid); if (!hit || viaOf(hit.l) !== 'selskab') return '';
  const rd = insPeriod(m), miss = insMissing(lid, rd), nx = nextRenewal(m), pl = m.plan, ym = d => '1. ' + MONL[d.getMonth()] + ' ' + d.getFullYear();
  return `<div style="font-size:13px;margin:0 0 8px"><b>Skal bruges ved hver fornyelse</b> <span class="muted">(perioden fra ${ym(rd)})</span>
    ${INS_DOCS.map(([k, n, w]) => `<div class="docrow" style="font-size:13px"><span aria-hidden="true">${miss.includes(k) ? '◌' : '✅'}</span><span style="flex:1;min-width:150px"><b>${n}</b> <span class="muted">– ${w}</span></span>${S.assets && miss.includes(k) ? upBtn(lid, '', false, 'Upload', k) : ''}</div>`).join('')}
    <div class="docrow" style="font-size:13px"><span aria-hidden="true">➖</span><span style="flex:1;min-width:150px"><b>Betingelser</b> <span class="muted">– kun når vilkårene er ændret, eller I skifter selskab</span></span></div>
    ${pl && pl.per ? `<p class="muted" style="margin:4px 0 0">Seneste betalingsoversigt: ${String(pl.per).replace('.', ',')} kr/md${pl.first && Math.abs(pl.first - pl.per) > 1 ? `, første betaling ${String(pl.first).replace('.', ',')} kr` : ''}.</p>` : ''}
    <p class="muted" style="margin:4px 0 0">${new Date() >= new Date(nx - INS_LEAD * 864e5) ? (miss.length ? '<b>Papirerne er på vej nu</b>' : 'Alt er uploadet for den nye periode') : `Næste gang: omkring <b>${dShort(new Date(nx - INS_LEAD * 864e5))} ${new Date(nx - INS_LEAD * 864e5).getFullYear()}</b>`}${m.provider ? ` – hentes hos ${esc(m.provider)}` : ''}. Appen minder jer om det.</p></div>`;
}
function docFold(lid, list, html){ return list.length > 2 && list.every(d => docRead(lid, d)) ? `<details class="fold" style="margin:2px 0 6px"><summary style="font-size:13.5px">${list.length} dokumenter <span class="st-good" style="font-weight:400">✓ alle læst af Claude</span></summary>${html}</details>` : html; }
function docsHtml(lid){
  const list = (S.docs.lines || {})[lid] || [], both = BOTH_RE.test(String(lid)), miss = both ? whoMissing(list) : [];
  return `<div class="box" id="docbox-${lid}"><h4>${lid === 'andet' ? 'Upload et andet dokument' : 'Dokumenter'}</h4>${lid === 'andet' ? '<p class="muted" style="margin:0 0 6px;font-size:13px">Står dokumentet ikke på listen, så læg det her. Claude læser det og finder ud af, hvor tallene hører til.</p>' : ''}${insDocBox(lid)}${docFold(lid, list, list.map((d, i) => `<div class="docrow"><span aria-hidden="true">${/pdf/.test(d.type) ? '📄' : /image/.test(d.type) ? '🖼' : '📎'}</span>${S.assets && S.assets.resolve ? `<a href="#" data-act="openDoc" data-l="${lid}" data-i="${i}">${esc(d.name)}</a>` : `<a href="/_blob/${esc(d.id)}" target="_blank" rel="noopener">${esc(d.name)}</a>`}<span class="muted dm">${d.who ? esc(d.who) + ' · ' : ''}${d.size ? Math.max(1, Math.round(d.size / 1024)) + ' KB · ' : ''}${esc(d.date || '')}${docReadTag(lid, d)}</span>${S.assets ? `<button class="btn ghost small danger" data-act="delDoc" data-l="${lid}" data-i="${i}">Slet</button>` : ''}</div>`).join('')) || (lid === 'andet' ? '' : '<p class="muted" style="margin:0 0 6px;font-size:13px">Ingen dokumenter endnu – fx police, kontrakt eller kvittering.</p>')}
    ${both ? `<p style="font-size:12.5px;margin:4px 0 2px">👥 <b>Skal uploades for jer begge</b> – I har hver jeres${!list.length ? ' – én fil for hver' : miss.length ? ` · <span class="badge warn">mangler ${esc(miss.join(' og '))}</span>` : ' · <span class="st-good">✓ begge er uploadet</span>'}</p>` : ''}
    ${S.assets ? (both ? `<span style="display:flex;gap:6px;flex-wrap:wrap">${adults().map(p => upBtn(lid, p, miss.includes(p))).join('')}</span>` : upBtn(lid)) : '<p class="muted" style="font-size:12.5px;margin:0">Dokumenter kan kun vedhæftes af ejeren af appen.</p>'}</div>`;
}
// Dato, hvis Claude har læst dokumentet – opgaverne fører hver deres liste.
function docRead(lid, d){ const id = d && d.id; if (!id) return null;
  const p = ((S.papers || {}).read || {})[id]; if (p) return typeof p === 'string' ? p : p.date || '1';
  const t = (taxData().docRead || {})[id]; if (t) return t;
  const im = ((S.ins.lines || {})[lid] || {}).docRead; if (im && im[id]) return im[id];
  const lm = (((S.loans || {}).lines || {})[lid] || {}).docRead; if (lm && lm[id]) return lm[id];
  if (/^mobiltilbud-/.test(String(lid))){ const tm = ((((S.tel || {}).providers || {})[String(lid).slice(12)]) || {}).docRead; if (tm && tm[id]) return tm[id]; }
  if (/^(lade|el)tilbud-/.test(String(lid))){ const cm = ((((S.chg || {}).providers || {})[String(lid).replace(/^(lade|el)tilbud-/, '')]) || {}).docRead; if (cm && cm[id]) return cm[id]; }
  return null; }
function paperTarget(lid){ lid = String(lid); return lid === 'andet' || /^(skat|pension|ejendomsskat)-\d{4}$/.test(lid) || /^(lade|el|mobil)tilbud-/.test(lid) || !!(S.ins.lines || {})[lid] || insLines(B()).some(x => x.l.id === lid) || Object.values((S.papers || {}).wish || {}).some(w => w && w.lid === lid) || allLines(remBudget(), l => /^(fjern)?varme\b|^vand\b/i.test(l.name.trim())).some(x => x.l.id === lid) || (carLoanLine(remBudget()) || {}).id === lid || mortgageLines(remBudget()).some(x => x.l.id === lid); }
function docReadTag(lid, d){
  if (!paperTarget(lid)) return '';
  const rd = docRead(lid, d); if (rd) return ` · <span class="st-good">✓ læst af Claude${/^\d{4}-\d{2}-\d{2}$/.test(rd) ? ' ' + esc(dkDate(rd)) : ''}</span>`;
  return String(d.id).startsWith('gh:') ? ' · <span>⏳ venter på Claude – læses ' + readWhen() + '</span>' : ' · <span>kun gemt på denne enhed – slå GitHub-synk til, så Claude kan læse den</span>';
}
const refreshDocs = lid => { const el = $('#docbox-' + lid); if (el) el.outerHTML = docsHtml(lid); };
async function uploadDoc(lid, file, who, kind){
  if (!S.assets) return; const ext = (file.name.split('.').pop() || '').toLowerCase(), type = DOC_TYPES[ext] || (Object.values(DOC_TYPES).includes(file.type) ? file.type : ''); // netbankens filer kan mangle endelsen
  if (!type){ toast('Filtypen understøttes ikke – brug PDF, billede, CSV eller tekst'); return; }
  toast('Uploader ' + file.name + '…');
  try { const r = await S.assets.upload(file, {type}); S.docs.lines = S.docs.lines || {}; (S.docs.lines[lid] = S.docs.lines[lid] || []).push({id: r.id, name: file.name, type: r.contentType || type, size: r.sizeBytes || file.size, date: new Date().toISOString().slice(0, 10), ...(who ? {who} : {}), ...(kind ? {kind} : {})}); saveDocs(); refreshDocs(lid); render(); toast('Dokumentet er gemt ✓'); }
  catch (e){ const c = e && e.code, why = c === 'too_large' ? 'Filen er for stor (maks. 20 MB).' : c === 'quota_or_state' ? 'Der er ikke mere plads.' : c === 'offline' ? 'Der er ikke forbindelse til nettet. Prøv igen om lidt.' : c === 'auth' ? 'Adgangen til GitHub er udløbet. Opret en ny nøgle, og indsæt den under synkronisering.' : c === 'denied' ? 'GitHub gav ikke lov til at gemme filen. Tjek, at nøglen må skrive i jeres private arkiv.' : c === 'unreadable' ? 'Filen kunne ikke læses. Gem den først på telefonen (fx i Filer/Overførsler), og vælg den derfra.' : `GitHub svarede med en fejl${e && e.status ? ' (' + e.status + ')' : ''}. Prøv igen om lidt.`;
    openModal(`<h2>Filen blev ikke uploadet</h2><p style="margin:0 0 8px"><b>${esc(file.name)}</b></p><p style="margin:0">${esc(why)}</p><p class="muted" style="font-size:13px;margin:10px 0 0">Virker det stadig ikke, så send filen til Claude i chatten – så lægger Claude den ind.</p><div class="acts"><span class="sp"></span><button class="btn primary" data-act="close">OK</button></div>`); }
}

/* ---------- FORSIKRINGSGENNEMGANG ---------- */
const REVIEW_YEARS = 2, MAX_SNOOZE_MONTHS = 12;
const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function addMonthsStr(ds, n){ const [y, m, d] = ds.split('-').map(Number); const dt = new Date(y, m - 1 + n, Math.min(d || 1, 28)); return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0'); }
const dkDate = ds => { if (!ds) return ''; const [y, m, d] = ds.split('-').map(Number); return d + '. ' + MONL[m - 1] + ' ' + y; };
function reviewState(){ const r = S.insrev || {}; if (!r.nextReview) return null; const due = r.snoozedUntil || r.nextReview, max = addMonthsStr(r.nextReview, MAX_SNOOZE_MONTHS);
  return {r, due, isDue: todayStr() >= due, max, canSnooze: due < max, daysLeft: Math.round((new Date(due) - new Date(todayStr())) / 864e5)}; }
function payTerms(l){ const m = (S.ins.lines || {})[l.id] || {}; if (m.terms) return {t: m.terms, inf: false};
  const idx = l.amounts.map((v, i) => v ? i : -1).filter(i => i >= 0), n = idx.length; if (!n) return {t: '', inf: true};
  if (n >= 2 && idx.every((v, i) => !i || v === idx[i - 1] + 1)) return {t: 'Månedlig', inf: true};
  return {t: n >= 11 ? 'Månedlig' : n >= 4 ? 'Kvartalsvis' : n >= 2 ? 'Halvårlig' : 'Årlig', inf: true}; }
const isMonthly = t => /m(å|aa)nedlig/i.test(t || '');
const VIA = {selskab: 'Forsikringsselskab', bank: 'Bank', pension: 'Pension', forening: 'Forening/medlemskab'};
/* ---------- DÆKNINGSOVERBLIK (dobbeltdækning) ---------- */
const RISKS = [
  {k: 'rejse', t: 'Rejse – sygdom og hjemtransport', re: /rejse/i, tip: 'Tjek hvad indboets rejsedækning, Sygeforsikring “danmark” og evt. kreditkort dækker. Dækker de sygdom og hjemtransport i de lande, I rejser til, kan en separat rejseforsikring måske undværes.'},
  {k: 'afbestil', t: 'Afbestilling af rejser', re: /afbestil/i, tip: 'Afbestilling følger ofte med kreditkort eller rejseforsikring – betal den kun ét sted.'},
  {k: 'sundhed', t: 'Sundhed og behandling', re: /sundheds(sikring|forsikring)|syge?sikring|sygeforsikring|fysioterap|kiropr|psykolog/i, tip: 'Tilskud (fx “danmark”) og behandling (sundhedsforsikring) overlapper delvist. Har I sundhedsforsikring via arbejde eller pension (se PensionsInfo.dk), er en privat måske overflødig.'},
  {k: 'ulykke', t: 'Ulykke (fritid)', re: /ulykke/i, tip: 'Arbejdsulykker dækkes af arbejdsskadesikringen. Tjek PensionsInfo.dk for ulykkes- eller invaliditetsdækning via pension og fagforening.'},
  {k: 'kritisk', t: 'Kritisk sygdom', re: /kritisk sygdom/i, tip: 'Kritisk sygdom følger ofte med pensionsordningen – tjek PensionsInfo.dk.'},
  {k: 'idtyveri', t: 'ID-tyveri', re: /id-tyveri|identitetstyveri/i, tip: 'Lille beløb – men det skal kun betales ét sted.'},
  {k: 'vejhjaelp', t: 'Vejhjælp', re: /vejhjælp/i, per: true, tip: 'Vejhjælp på hver bil er ikke dobbelt. Tjek om bilfabrikantens mobilitetsgaranti, FDM eller kreditkort også dækker.'},
  {k: 'ansvar', t: 'Ansvar', re: /ansvar/i, ok: true, tip: 'Husejeransvar, privatansvar og bilens ansvar dækker forskellige ting – normalt ikke dobbelt.'},
  {k: 'retshjaelp', t: 'Retshjælp', re: /retshjælp/i, ok: true, tip: 'Retshjælp følger gratis med i pakkerne og udbetales kun fra én – normalt ikke dobbelt.'}
];
const COVER_PRESETS = [['Sygeforsikring “danmark”', ['rejse', 'sundhed']], ['Kreditkort med rejseforsikring', ['rejse', 'afbestil']], ['Sundhedsforsikring via arbejde/pension', ['sundhed', 'kritisk']], ['FDM-medlemskab', ['vejhjaelp']], ['Fagforening', ['ulykke']]];
const coverData = () => Object.assign({ovr: {}, extra: [], ok: {}}, S.ins.cover || {});
function coverSources(b){
  const out = [], cd = coverData();
  for (const {l} of insLines(b)){ if (!sum(l.amounts) || viaOf(l) === 'bank') continue; const m = (S.ins.lines || {})[l.id] || {};
    const txt = [l.name, m.provider, m.coverage, m.details].filter(Boolean).join(' '), dk = viaOf(l) === 'forening' && /danmark/i.test(txt);
    const auto = RISKS.filter(r => r.re.test(txt)).map(r => r.k); if (dk && !m.coverage) ['rejse', 'sundhed'].forEach(k => { if (!auto.includes(k)) auto.push(k); });
    out.push({id: l.id, name: l.name + (m.provider ? ' (' + m.provider + ')' : '') + (dk ? ' (medlemskab)' : ''), auto, typ: dk && !m.coverage, car: /\bbil\b|bil:|bilforsikring/i.test(txt)}); }
  for (const x of cd.extra) out.push({id: 'x:' + x.id, name: x.name, auto: x.risks || [], extra: true});
  return out.map(s2 => Object.assign(s2, {risks: RISKS.map(r => r.k).filter(k => { const o = cd.ovr[s2.id + '|' + k]; return o != null ? o : s2.auto.includes(k); })}));
}
function coverRows(b){ const src = coverSources(b); if (!src.length) return [];
  return RISKS.map(r => { const hit = src.filter(s2 => s2.risks.includes(r.k)); const nonCar = hit.filter(s2 => !s2.car);
    const dbl0 = !r.ok && (r.per ? hit.some(s2 => s2.car) && nonCar.length >= 1 : hit.length >= 2), okd = dbl0 && (coverData().ok || {})[r.k]; return {r, hit, dbl: dbl0 && !okd, okd}; }); }
function coverCard(b){
  const rows = coverRows(b); if (!rows.length) return '';
  const nD = rows.filter(x => x.dbl).length;
  const row = ({r, hit, dbl, okd}) => `<div class="idea" style="padding:8px 0;display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap"><span aria-hidden="true" style="width:20px">${dbl ? '⚠' : okd ? '✅' : hit.length ? '✓' : '–'}</span><div style="flex:1;min-width:200px"><b>${esc(r.t)}</b>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">${hit.length ? hit.map(s2 => `<span class="flag ${dbl ? 'up' : ''}">${esc(s2.name)}${s2.typ ? ' *' : ''}</span>`).join('') : '<span class="muted" style="font-size:12.5px">Ikke fundet i jeres policer</span>'}</div>
    ${dbl || (r.ok && hit.length > 1) ? `<div class="muted" style="font-size:12.5px;margin-top:4px">${esc(r.tip)}</div>` : ''}
    ${dbl ? `<button class="btn small ghost" data-act="coverOk" data-k="${r.k}" style="margin-top:4px">Afklaret – ikke dobbelt</button>` : ''}
    ${okd ? `<div class="st-good" style="font-size:12.5px;margin-top:4px">✓ Afklaret${okd.note ? ': ' + esc(okd.note) : ''} <button class="btn small ghost" data-act="coverOk" data-k="${r.k}" data-v="0">Fortryd</button></div>` : ''}</div></div>`;
  return `<div class="card" id="coverCard"><h2 style="display:flex;gap:8px;align-items:center"><span style="flex:1">Dækningsoverblik ${stBadge(nD, 'mulig dobbeltdækning', 'Ingen dobbeltdækning')}</span><button class="btn small" data-act="coverEdit">Ret dækninger</button></h2>
    ${nD ? `<div class="banner warn"><b>${nD} ${nD > 1 ? 'risici' : 'risiko'} er dækket flere steder</b> – tjek om I betaler dobbelt. Bankforsikringer er ikke med.</div>` : '<p class="muted" style="margin:0 0 6px">Ingen tegn på dobbeltdækning ud fra det, appen kender. Bankforsikringer er ikke med, da de er obligatoriske i forhold til lån.</p>'}
    ${rows.filter(x => x.dbl).map(row).join('')}
    <details class="fold"><summary>Alle risici (${rows.length})</summary>${rows.filter(x => !x.dbl).map(row).join('')}</details>
    <details class="fold"><summary>Sådan undersøger I det</summary><ul style="margin:6px 0 0;padding-left:20px;font-size:13.5px;color:var(--ink-2)">
      <li><b>PensionsInfo.dk</b> (MitID): viser forsikringer via pension og arbejdsplads – sundhed, kritisk sygdom, invaliditet.</li>
      <li><b>danmark.dk</b>: hvad jeres medlemsgruppe giver på rejse og til behandlinger.</li>
      <li><b>Forsikringsselskabet</b>: spørg præcist hvad fx indboets rejsedækning dækker (sygdom, hjemtransport, afbestilling, bagage, lande).</li>
      <li><b>Netbanken</b>: tjek om jeres kreditkort har rejse- eller afbestillingsforsikring.</li>
      <li>Tilføj medlemskaber og kort under <b>Ret dækninger</b>, så de kommer med i overblikket.</li></ul></details>
    <p class="muted" style="font-size:12.5px;margin:6px 0 0">Appen læser dækningerne fra policeteksterne. Ret dem, hvis noget mangler eller er forkert. * = typisk dækning – tjek jeres egen.</p></div>`;
}
function coverModal(){
  const b = B(), cd = coverData(); let src = coverSources(b);
  const draw = () => { src = coverSources(b); $('#cvBody').innerHTML = src.map(s2 => `<div class="box" style="margin:8px 0"><div style="display:flex;gap:8px;align-items:center"><b style="flex:1">${esc(s2.name)}</b>${s2.extra ? `<button class="btn small ghost danger" data-act="cvDel" data-id="${esc(s2.id)}">Fjern</button>` : ''}</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${RISKS.map(r => `<button class="chip ${s2.risks.includes(r.k) ? 'on' : ''}" data-act="cvTog" data-id="${esc(s2.id)}" data-k="${r.k}">${esc(r.t.split(' – ')[0])}</button>`).join('')}</div></div>`).join(''); };
  openModal(`<h2>Ret dækninger</h2><p class="muted" style="margin:0 0 8px">Tryk på en risiko for at slå den til eller fra for policen. Tilføj medlemskaber, kort og forsikringer via arbejde, så de kommer med i sammenligningen.</p>
    <div id="cvBody"></div>
    <h4 style="margin:12px 0 6px">Tilføj</h4><div style="display:flex;gap:6px;flex-wrap:wrap">${COVER_PRESETS.map(([n], i) => `<button class="btn small" data-act="cvAdd" data-i="${i}">+ ${esc(n)}</button>`).join('')}</div>
    <div class="row2" style="margin-top:8px"><label class="field">Andet (navn)<input class="inp" id="cvName" placeholder="fx Rejseforsikring via Mastercard"></label><div class="field" style="justify-content:flex-end"><button class="btn small" data-act="cvAddOwn">+ Tilføj</button></div></div>
    <div class="acts"><span class="sp"></span><button class="btn primary" data-act="cvDone">Færdig</button></div>`, () => {
    const save = () => { S.ins = Object.assign({}, S.ins, {cover: cd}); saveIns(); draw(); };
    draw();
    MODAL_ACTS = {
      cvTog(t){ const s2 = src.find(x => x.id === t.dataset.id); if (!s2) return; const k = t.dataset.k, on = !s2.risks.includes(k);
        if (s2.extra){ const x = cd.extra.find(e => 'x:' + e.id === s2.id); x.risks = on ? (x.risks || []).concat(k) : (x.risks || []).filter(r => r !== k); }
        else { const key = s2.id + '|' + k; if (on === s2.auto.includes(k)) delete cd.ovr[key]; else cd.ovr[key] = on; }
        save(); },
      cvAdd(t){ const [n, r] = COVER_PRESETS[+t.dataset.i]; cd.extra = cd.extra.concat({id: uid(), name: n, risks: r.slice()}); save(); },
      cvAddOwn(){ const n = $('#cvName').value.trim(); if (!n) return; cd.extra = cd.extra.concat({id: uid(), name: n, risks: []}); $('#cvName').value = ''; save(); },
      cvDel(t){ cd.extra = cd.extra.filter(e => 'x:' + e.id !== t.dataset.id); save(); },
      cvDone(){ closeModal(); render(); }
    };
  });
}
function viaOf(l){ const m = (S.ins.lines || {})[l.id] || {}; if (m.via) return m.via; const t = (l.name || '') + ' ' + (m.provider || '');
  if (/syge?sikring danmark|sygeforsikring/i.test(t)) return 'forening';
  if (/danica|pension|pfa|velliv|sampension|industriens|akademiker ?pension|lærernes|pka\b|topdanmark liv/i.test(t)) return 'pension';
  if (/\bbank|banken|nykredit|jyske|nordea|danske bank|realkredit|totalkredit|spar nord|sydbank|arbejdernes/i.test(t)) return 'bank'; return 'selskab'; }
const needsMonthly = l => viaOf(l) === 'selskab';
const monthlyIssue = l => { const pt = payTerms(l); return needsMonthly(l) && pt.t && !isMonthly(pt.t); };
function nextRenewal(m){ if (!m || !m.renewal) return null; const now = new Date(); let rd = new Date(now.getFullYear(), +m.renewal - 1, 1); if (rd < now) rd = new Date(now.getFullYear() + 1, +m.renewal - 1, 1); return rd; }
function reviewCard(){
  const st = reviewState(), r = S.insrev || {};
  let body;
  if (!st) body = `<p style="margin:0">Når I har skiftet forsikring, starter et 2-års-ur. Derefter foreslår appen en ny gennemgang af policer, betingelser og priser. Er I tilfredse, kan I bare beholde dem et år mere.</p>
    <div class="toolbar" style="margin:10px 0 0"><button class="btn small" data-act="revSetSwitch">Registrér dato for seneste skift</button><button class="btn small" data-act="revOpen">Start gennemgang nu</button></div>`;
  else body = `<p style="margin:0">${r.lastSwitch ? 'Seneste skift: <b>' + dkDate(r.lastSwitch) + '</b> · ' : ''}Næste gennemgang: <b>${dkDate(st.due)}</b>${r.snoozedUntil ? ` <span class="badge">udsat</span>` : ''}${st.isDue ? ' <span class="badge acc">nu</span>' : ` <span class="muted">(om ${st.daysLeft > 60 ? Math.round(st.daysLeft / 30.4) + ' måneder' : st.daysLeft + ' dage'})</span>`}</p>
    <div class="toolbar" style="margin:10px 0 0"><button class="btn small ${st.isDue ? 'primary' : ''}" data-act="revOpen">${st.isDue ? 'Start gennemgang' : 'Gennemgå nu'}</button>${st.isDue ? '<button class="btn small" data-act="revKeepNow">Behold – næste om 1 år</button>' : ''}${st.isDue && st.canSnooze ? '<button class="btn small ghost" data-act="revSnooze">Udsæt</button>' : ''}<button class="btn small ghost" data-act="revSetSwitch">Ret dato for skift</button></div>`;
  const rv = S.review && S.review.text ? `<details class="fold" style="margin-top:10px"><summary>Seneste gennemgang fra Claude (${esc(dkDate(S.review.date))})</summary><div class="ai" style="margin-top:6px">${md(S.review.text)}</div></details>` : '';
  return `<div class="card"><h2>Forsikringsgennemgang ${st ? (st.isDue ? '<span class="badge acc stb">Tid til gennemgang – hvis I vil</span>' : stBadge(0, '', 'Næste ' + dkDate(st.due))) : ''}<span class="hint">hvert ${REVIEW_YEARS}. år efter skift · månedlig betaling hos forsikringsselskaber</span></h2>${mFold('insrev', 'Se gennemgangen', body + rv, st && st.isDue)}</div>`;
}
function setSwitchModal(){
  const r = S.insrev || {};
  openModal(`<h2>Seneste skift af forsikring</h2><p class="muted" style="margin:0 0 12px">Næste gennemgang bliver ${REVIEW_YEARS} år efter denne dato.</p>
    <label class="field" style="max-width:240px">Dato for skift<input class="inp" type="date" id="ssD" value="${esc(r.lastSwitch || todayStr())}"></label>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="ssGo">Gem</button></div>`, () => {
    MODAL_ACTS = { ssGo(){ const d = $('#ssD').value; if (!d) return; registerSwitch(d); closeModal(); render(); } };
  });
}
function registerSwitch(dateStr){ S.insrev = Object.assign({}, S.insrev, {lastSwitch: dateStr, nextReview: addMonthsStr(dateStr, REVIEW_YEARS * 12), snoozedUntil: null, history: ((S.insrev || {}).history || []).concat({type: 'skift', date: dateStr})}); saveInsrev(); }
function snoozeModal(){
  const st = reviewState(); if (!st) return; const opts = [1, 3, 6, 12].map(n => ({n, d: addMonthsStr(todayStr(), n)})).filter(o => o.d <= st.max);
  openModal(`<h2>Udsæt forsikringsgennemgangen</h2><p class="muted" style="margin:0 0 12px">Den kan udsættes til senest ${dkDate(st.max)} (1 år efter den planlagte dato).</p>
    ${opts.length ? `<div class="toolbar">${opts.map(o => `<button class="btn" data-act="snGo" data-d="${o.d}">${o.n} måned${o.n > 1 ? 'er' : ''}<span class="muted" style="font-size:12px"> · ${dkDate(o.d)}</span></button>`).join('')}${opts[opts.length - 1].d < st.max ? `<button class="btn" data-act="snGo" data-d="${st.max}">Maksimalt · ${dkDate(st.max)}</button>` : ''}</div>` : '<p class="st-crit">Gennemgangen kan ikke udsættes mere.</p>'}
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Luk</button></div>`, () => {
    MODAL_ACTS = { snGo(t){ S.insrev = Object.assign({}, S.insrev, {snoozedUntil: t.dataset.d, history: (S.insrev.history || []).concat({type: 'udsat', date: todayStr(), until: t.dataset.d})}); saveInsrev(); closeModal(); render(); toast('Udsat til ' + dkDate(t.dataset.d)); } };
  });
}
function reviewPackage(){
  const b = B(), L = insLines(b).filter(({l}) => viaOf(l) !== 'bank' && (sum(l.amounts) || ((S.ins.lines || {})[l.id] || {}).provider));
  let t = `Forsikringsgennemgang for familien (${dkDate(todayStr())}). Krav: forsikringer i forsikringsselskaber skal kunne betales månedligt. Forsikringer gennem bank og pension beholdes som de er (fx årlig betaling).\n\n`;
  L.forEach(({l}) => { const m = (S.ins.lines || {})[l.id] || {}, p = insPrice(l), rd = nextRenewal(m);
    t += `• ${l.name}: ${m.provider || 'selskab ukendt'}, ${fmt(Math.round(p.now / 12))} kr/md (${fmt(p.now)} kr/år)${m.deductible ? ', selvrisiko ' + m.deductible : ''}${rd ? ', hovedforfald ' + rd.getDate() + '. ' + MONL[rd.getMonth()] + ' ' + rd.getFullYear() : ''}, betaling: ${payTerms(l).t || 'ukendt'}${needsMonthly(l) ? '' : ' (via ' + VIA[viaOf(l)].toLowerCase() + ' – beholdes, undtaget kravet om månedlig betaling)'}.\n  Dækning: ${m.coverage || '–'}\n`; });
  const qs = Object.values(S.quotes || {}).filter(q => q.status !== 'afvist'); if (qs.length){ t += `\nModtagne tilbud:\n`; qs.forEach(q => { const ln = findLineIn(b, q.lineId); t += `• ${q.company} – ${ln ? ln.l.name : ''}: ${fmt(q.yearly)} kr/år, månedlig betaling: ${q.monthly || 'ukendt'}${q.monthlyFee ? ' (gebyr ' + q.monthlyFee + ' kr/md)' : ''}\n`; }); }
  return t;
}
function reviewModal(){
  const b = B(), L = insLines(b).filter(({l}) => viaOf(l) !== 'bank' && (sum(l.amounts) || ((S.ins.lines || {})[l.id] || {}).provider)), st = reviewState(), now = new Date();
  const notMon = L.filter(({l}) => monthlyIssue(l));
  const rows = L.map(({l}) => { const m = (S.ins.lines || {})[l.id] || {}, p = insPrice(l), rd = nextRenewal(m), dl = rd ? new Date(rd.getTime() - 30 * 864e5) : null, docs = ((S.docs.lines || {})[l.id] || []).length;
    return `<tr><td><b>${esc(l.name)}</b><div class="muted" style="font-size:12px;white-space:normal;max-width:360px">${esc(m.coverage || 'Dækning ikke angivet')}</div></td><td>${esc(m.provider || '–')}</td><td class="num">${fmt(Math.round(p.now / 12))}/md<div class="muted" style="font-size:12px">${fmt(p.now)}/år</div></td><td>${esc(m.deductible || '–')}</td>
      <td>${rd ? `${rd.getDate()}. ${MONL[rd.getMonth()]} ${rd.getFullYear()}<div class="muted" style="font-size:12px">${dl > now ? 'opsig senest ' + dl.getDate() + '. ' + MONL[dl.getMonth()] : 'kort varsel mod gebyr'}</div>` : '–'}</td>
      <td>${(pt => !needsMonthly(l) ? `${esc(pt.t || '–')}<div class="muted" style="font-size:12px">via ${VIA[viaOf(l)].toLowerCase()} – beholdes</div>` : isMonthly(pt.t) ? '<span class="st-good">✓ Månedlig</span>' : pt.t ? `<span class="st-crit">⚠ ${esc(pt.t)}</span><div class="muted" style="font-size:12px">skift til månedlig</div>` : '<span class="muted">?</span>')(payTerms(l))}</td><td>${docs ? '📎 ' + docs : ''}</td></tr>`; }).join('');
  openModal(`<h2>Forsikringsgennemgang</h2><p class="muted" style="margin:0 0 10px">${st && st.r.lastSwitch ? `${REVIEW_YEARS} år siden skiftet ${dkDate(st.r.lastSwitch)}. ` : ''}Gennemgå dækning, betingelser og priser – og husk, at forsikringer i forsikringsselskaber skal kunne betales månedligt. Forsikringer gennem bank og pension beholdes.</p>
    <div class="tscroll"><table class="t" style="font-size:13px"><thead><tr><th>Police</th><th style="text-align:left">Selskab</th><th>Pris</th><th style="text-align:left">Selvrisiko</th><th style="text-align:left">Hovedforfald</th><th style="text-align:left">Betaling</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    ${notMon.length ? `<p class="st-crit" style="margin:10px 0 0">⚠ Betales ikke månedligt i dag: ${notMon.map(({l}) => esc(l.name)).join(', ')}. Bed selskabet om at lægge dem om til månedlig betaling.</p>` : ''}
    <div class="box"><h4>Tjekliste</h4><ul style="margin:0;padding-left:20px;font-size:14px;color:var(--ink-2)">
      <li>Passer dækningen stadig? Fx bilernes alder og kørsel, ændringer i huset, børnenes alder, jeres job (beskæftigelse på ulykke).</li>
      <li>Er der dobbeltdækning (ulykke, børneforsikringer, rejse, sundhed)?</li>
      <li>Indhent tilbud – kun fra selskaber, der tilbyder <b>månedlig betaling</b> (spørg til gebyr).</li>
      <li>Brug det bedste tilbud til at forhandle med jeres nuværende selskab.</li>
      <li>Opsig senest 30 dage før hovedforfald – eller med kort varsel mod gebyr.</li></ul></div>
    ${S.sample ? `<div class="box"><h4>Claudes vurdering</h4><p class="muted" style="margin:0 0 8px;font-size:13px">Claude gennemgår policer, betingelser og priser og foreslår, hvad I bør gøre.</p><button class="btn small primary" data-act="revAI">Få Claudes gennemgang</button><div class="ai" id="revOut" style="margin-top:8px">${S.review && S.review.text ? md(S.review.text) : ''}</div></div>` : ''}
    <div class="acts"><button class="btn" data-act="revCopy">Kopiér til Claude</button><a class="btn" href="#forsikringer/quoteCard" data-act="close">Indhent tilbud</a><span class="sp"></span>${st && st.isDue && st.canSnooze ? '<button class="btn" data-act="revSnooze2">Udsæt</button>' : ''}<button class="btn" data-act="revKeep">Behold – næste om 1 år</button><button class="btn" data-act="close">Luk</button></div>`, () => {
    MODAL_ACTS = {
      async revCopy(){ try { await navigator.clipboard.writeText(reviewPackage() + '\nGennemgå venligst policer, betingelser og priser, sammenlign med andre selskaber, og giv en anbefaling. Krav: månedlig betaling for forsikringer i forsikringsselskaber; forsikringer gennem bank og pension beholdes.'); toast('Kopieret – indsæt i en samtale med Claude'); } catch (e){ toast('Kunne ikke kopiere'); } },
      revSnooze2(){ closeModal(); snoozeModal(); },
      revKeep(){ const d = addMonthsStr(todayStr(), 12); S.insrev = Object.assign({}, S.insrev, {nextReview: d, snoozedUntil: null, history: ((S.insrev || {}).history || []).concat({type: 'gennemgået', date: todayStr()})}); saveInsrev(); closeModal(); render(); toast('Næste gennemgang ' + dkDate(d)); },
      async revAI(btn){ if (!S.sample) return; btn.disabled = true; btn.textContent = 'Claude gennemgår…'; const out = $('#revOut');
        const prompt = `Du er en uvildig dansk forsikringsrådgiver. Gennemgå familiens forsikringer nedenfor: dækning, selvrisiko, betingelser og priser. Vurdér prisniveauet i forhold til det danske marked, peg på dobbeltdækning, over- eller underforsikring og ting der bør justeres, og giv en prioriteret liste med 5-8 konkrete handlinger med estimeret besparelse i kr/år hvor muligt. Krav: forsikringer i forsikringsselskaber skal kunne betales månedligt – fremhæv hvis en af dem ikke opfylder det. Forsikringer gennem bank og pension skal beholdes som de er (også årlig betaling) – foreslå ikke at skifte eller omlægge dem. Nævn frister (opsigelse senest 30 dage før hovedforfald). Svar på dansk som punktliste med fede overskrifter. Vær ærlig om usikkerhed.\n\n${reviewPackage()}`;
        try { const r = await S.sample(prompt, {modelTier: 'complex', onText: ({text}) => { if (out) out.innerHTML = md(text); }}); S.review = {date: todayStr(), text: r.text, by: 'app'}; saveReview(); toast('Gennemgangen er gemt ✓'); }
        catch (e){ if (out) out.innerHTML = '<p class="st-crit">Claude kunne ikke svare lige nu – prøv igen senere.</p>'; }
        btn.disabled = false; btn.textContent = 'Få Claudes gennemgang igen'; }
    };
  }, true);
}

/* ---------- HUSKELISTE ---------- */
function reminderItems(b){
  const items = [], now = new Date(), y = now.getFullYear(), cm = now.getMonth(), dd = d => d.getDate() + '. ' + MONL[d.getMonth()] + (d.getFullYear() !== y ? ' ' + d.getFullYear() : '');
  if (+b.year === y){ const open = []; for (let m = 0; m < cm; m++) if (!isRec(b, m)) open.push(MONL[m]); if (open.length) items.push(['🧮', `Afstem ${open.length > 3 ? open.length + ' måneder (' + open.slice(-2).join(', ') + ' m.fl.)' : open.join(', ')}`, 'href', '#afstem']); }
  if (+b.year === y && cm >= 9 && !S.years[String(y + 1)]) items.push(['🗓', `Opret budget ${y + 1} – det bygger på årets registrerede beløb`, 'act', 'newYear']);
  if (+b.year === y){ const grp = {};
    for (const {l} of insLines(b)){
      const m = (S.ins.lines || {})[l.id]; if (!m || !m.renewal || !sum(l.amounts) || viaOf(l) !== 'selskab') continue;
      let rd = new Date(y, +m.renewal - 1, 1); if (rd < now) rd = new Date(y + 1, +m.renewal - 1, 1);
      if ((rd - now) / 864e5 > 75) continue; const k = (m.provider || '') + '|' + rd.getTime(); (grp[k] = grp[k] || {rd, prov: m.provider, names: []}).names.push(l.name); }
    for (const g of Object.values(grp)){ const dl = new Date(g.rd.getTime() - 30 * 864e5);
      items.push(['🛡', `${g.names.join(', ')}${g.prov ? ' (' + g.prov + ')' : ''} fornyes ${dd(g.rd)} – ${dl > now ? 'opsig senest ' + dd(dl) + ', hvis I vil skifte' : 'fristen er passeret, men I kan skifte med kort varsel mod gebyr'}`, 'href', '#forsikringer', 'opt']); } }
  const rs = reviewState(); if (rs && rs.isDue) items.push(['🛡', `Forsikringsgennemgang${rs.r.lastSwitch ? ' – ' + REVIEW_YEARS + ' år siden skiftet' : ''}: sammenlign priserne, eller behold forsikringerne et år mere`, 'act', 'revOpen', 'opt']);
  { const nowd = new Date(), py = String(nowd.getFullYear() - 1); if (nowd.getMonth() <= 1 && S.years[py] && !(S.years[py].reportSeen)) items.push(['📋', `Årsopgørelsen for ${py} er klar`, 'act', 'yearReport']); }
  { const nd = S.years[String(new Date().getFullYear() + 1)]; if (nd && nd.draft && String(+b.year) !== nd.year + '' ) { const sc = saldoCheck(nd); items.push(['📝', `Udkast til budget ${nd.year} står klar – gennemse og godkend${sc && !sc.ok ? ` (laveste saldo ${kr(sc.min)} i ${MONL[sc.minM]} – hæv overførslen ${kr(sc.per)} pr. person i ${sc.minM ? 'januar–' + MONL[sc.minM] : 'januar'})` : ''}`, 'year2', String(nd.year)]); } }
  { const nf = openFinds().length; if (nf) items.push(['🧾', `${nf} prisændring${nf > 1 ? 'er' : ''} fundet i jeres mails – gennemse`, 'act', 'finds']); }
  try { const tb = telBest(); if (tb && tb.gain >= 600) items.push(['📱', `Mobil og streaming: ca. ${kr(tb.gain)} billigere om året med ${tb.best.pk ? tb.best.pk.name : 'rene mobilabonnementer + streaming købt direkte'} – se Spar → Mobil`, 'href', '#besparelser/telCard', 'opt']); } catch (e){}
  try { const ob = ownBox(); if (ob && ob.turned) items.push(['🔌', `Egen ladeboks uden abonnement ville have været ca. ${kr(ob.last.clever - ob.last.own)} billigere end ${chgP().provider} de seneste 12 måneder – se El`, 'href', '#el/ownBox', 'opt']); } catch (e){}
  { const mk = chgMissing(); if (mk) items.push(['🔌', `Notér opladning for ${ymNice(mk)} i Ladeaftale-tjek`, 'act', 'chgAdd']); const cb = comboBest(), sm = chgSummary();
    if (cb){ if (cb.gain > chgP().threshold) items.push(['🔌', `Opladning + el: ${cb.best.L.name} + ${cb.best.E.name} er ca. ${kr(cb.gain)} billigere om året end det, I har nu – se El`, 'href', '#el/comboBox', 'opt']); }
    else { const fc = chgFc(), d = fc || sm; if (d && d.diff > chgP().threshold) items.push(['🔌', `${chgP().provider} koster ca. ${kr(d.diff)} mere om året end ${d.bestName}${fc ? ' (helårsestimat)' : ''} – se Ladeaftale-tjek`, 'href', '#el', 'opt']); } }
  { const cu = cleanupCandidates(b).filter(x => x.def).length; if (cu && !b.cleanSeen) items.push(['🧹', `${cu} post${cu > 1 ? 'er' : ''} uden beløb kan ryddes op`, 'act', 'cleanup', 'opt']); }
  for (const x of childEvents(b)) if (x.y === +b.year + 1 && x.hit && !knownChange(x.hit.l, x.y) && x.ev !== 'stop' && (new Date().getFullYear() === +b.year)) items.push(['🧒', `${x.k.name} fylder ${x.age} i ${x.y} – notér den nye ydelse`, 'act', 'childKnownR:' + x.hit.c.id + ':' + x.hit.l.id + ':' + x.ev + ':' + (x.bm != null ? x.bm + 2 : 1)]);
  { const sy = surplusYear(), rec = sy && ((S.hh.surplus || {})[sy]); const sb = sy && S.years[sy];
    if (rec && !rec.done) items.unshift(['🏦', `Husk at overføre ${kr(rec.amt)} fra budgetkontoen til ${rec.to} i banken (${MONL[rec.tm]} ${rec.ty}) – tryk Gjort, når det er overført`, 'btn', 'surplusDone|Gjort ✓|' + sy]);
    else if (sb && !rec){ const pl = bufferPlan(sb, calc(sb)); if (pl.move >= 1000) items.unshift(['💰', `Ca. ${kr(pl.move)} af overskuddet for ${sy} kan flyttes fra budgetkontoen til opsparing – ${creditAmt() ? 'saldoen går stadig ikke i minus' : 'bufferen på ' + kr(pl.buf) + ' holder stadig'}`, 'btn', 'surplusMove|Flyt|' + sy, 'opt']); } }
  transferAlerts().forEach(a => items.unshift(['🏦', `Ret fast overførsel i netbanken: ${a.x.l.name} ${fmt(a.c.from)} → ${fmt(a.c.to)} kr – første gang ${bankDayTxt(a.d)} (sidste bankdag i ${MONL[a.c.m]})`, 'btn', `trDone|Rettet ✓|${a.key}`]));
  { const ye = yearEndState(); if (ye && ye.left) items.push(['🗓', `Årsskifte ${ye.y} → ${ye.y + 1}: ${ye.left} punkt${ye.left > 1 ? 'er' : ''} mangler på tjeklisten`, 'act', 'goYE']); }
  { const sm = chgSummary(), st = chgStreak(); const fc = chgFc(), d = fc ? fc.diff : sm ? sm.diff : 0; if (sm && d > 0 && d <= chgP().threshold && st >= 6) items.push(['⚡', `${sm.bestName} har været billigere end ${chgP().provider} ${st} måneder i træk, men over et helt år er forskellen kun ca. ${kr(d)} – under jeres grænse på ${kr(chgP().threshold)}`, 'href', '#el', 'opt']); }
  try { Object.entries((S.tips || {}).items || {}).forEach(([id, x]) => { if (!x || x.hidden || !x.due || /droppet|gennemfoert/.test((S.sv.items['tip:' + id] || {}).status || '')) return; const t = todayStr(); if (t <= x.due && addMonthsStr(t, 1) >= x.due) items.push([String(x.icon || '💡').slice(0, 4), `${x.dueText || x.title} – senest ${dkDate(x.due)}`, 'href', x.dueHref || '#besparelser', 'opt']); }); } catch (e){}
  try { taxReminders().forEach(x => items.push(x)); } catch (e){}
  try { const ls = loanState(); if (ls.miss.length && !ls.ck.date) items.push(['🏡', 'Udfyld realkreditlånets type, rente og restgæld (eller upload årsoversigten), så Claude kan tjekke omlægning', 'href', '#besparelser/loanCard', 'opt']); ioEnds().forEach(x => { if (todayStr() >= x.from && todayStr() <= x.til) items.push(['🏦', `Lav en ny aftale med banken om realkreditlånet${x.parts ? ' (' + x.parts + ')' : ''} – afdragsfriheden udløber ${dkDate(x.til)}`, 'href', '#besparelser/loanCard']); }); try { const bb = bankBrief(); if (bb.due) items.push(['🤝', `Book et møde med banken – oplægget er klar (${bb.why.join(', ')})`, 'href', '#besparelser/bankCard', 'opt']); } catch (e){} if (ls.act) items.push(['🏠', `Claude foreslår at undersøge en omlægning af realkreditlånet – se Realkredit-tjek`, 'href', '#besparelser/loanCard', 'opt']); } catch (e){}
  try { const pd = papersDue().filter(r => !r.noRem), grp = {}; { const ws = pd.filter(r => r.k === 'wish'); if (ws.length) items.push(['📎', `Claude mangler ${ws.length === 1 ? 'et dokument' : ws.length + ' dokumenter'}: ${ws.map(r => r.name + (r.both && r.docs.length && r.miss.length ? ` (mangler ${r.miss.join(' og ')})` : '')).join(' · ')}`, 'act', 'goPapers']); } pd.filter(r => r.k !== 'pol' && r.k !== 'wish').forEach(r => items.push([r.low ? '📄' : '📑', r.rem, 'act', 'goPapers']));
    pd.filter(r => r.k === 'pol').forEach(r => { const k = r.prov + r.ren + r.need.join(); (grp[k] = grp[k] || {r, names: []}).names.push(r.name); });
    Object.values(grp).forEach(({r, names}) => items.push(['📄', `Forsikring: hent ny ${r.need.map(insDocName).join(' og ')}${r.prov ? ' hos ' + r.prov : ''} og upload for ${names.join(', ')} (fornyes ${r.ren})`, 'act', 'goPapers'])); } catch (e){}
  try { const n = new Date(), Y = n.getFullYear(); if (n >= new Date(Y, 0, 15) && n <= new Date(Y, 2, 31, 23, 59) && !wealthSnaps().some(x => x.date >= Y + '-01-01')) items.push(['📈', `Lav årets formuestatus for ${Y} – restgæld og saldoer pr. 1. januar`, 'act', 'goWealth', 'opt']); } catch (e){}
  try { endingSoon(remBudget()).forEach(x => { const amt = Math.round(monthlyEq(x.l)), nm = x.e.m === 11 ? {y: x.e.y + 1, m: 0} : {y: x.e.y, m: x.e.m + 1};
    items.push(['💸', x.set ? `${x.l.name}: sidste betaling ${MONL[x.e.m]} ${x.e.y}${amt ? ` – frigør ca. ${kr(amt)}/md fra ${MONL[nm.m]}` : ''}. Læg en plan for pengene` : `${x.l.name} slutter måske ${MONL[x.e.m]} ${x.e.y} (ifølge noten) – bekræft slutdatoen`, 'act', 'goEnd', x.set ? 'opt' : '']); }); } catch (e){}
  try { const n0 = new Date(); (carList() || []).forEach(c => { const s = nextSyn(c.reg); if (s && (s - n0) / 864e5 <= 56) items.push(['🔧', `Book syn til ${c.short} – skal være synet senest ${s.getDate()}. ${MONL[s.getMonth()]}`, 'href', '#familie/carCard']); }); } catch (e){}
  try { const n0 = new Date(); if (n0.getMonth() >= 9) kidSaveRows().forEach((r, i) => { if (r.lastChance && r.has == null) items.push(['🧒', `Mulighed: børneopsparing til ${r.k.name} kan oprettes til og med 31. december ${r.openBy} – helt frivilligt`, 'href', '#familie/ks-' + i, 'opt']); }); } catch (e){}
  try { const n0 = new Date(); if (n0.getMonth() >= 10) kidSaveRows().forEach((r, i) => { if (r.s.remind && r.has && r.gap && r.plan.length && r.plan[0][0] === n0.getFullYear() && !r.selfY) items.push(['🧒', `Børneopsparing: indsæt ${kr(r.plan[0][1])} til ${r.k.name} inden nytår – så er I tættere på målet på ${kr(r.goal)}`, 'href', '#familie/ks-' + i]); }); } catch (e){}
  try { const dl = vurdDeadline(), v = vurdInfo(); if (dl && v.verdict !== 'ok' && (dl - new Date()) / 864e5 <= 45 && dl >= new Date(new Date().setHours(0, 0, 0, 0))) items.push(['🏠', `Ejendomsvurdering: ${v.verdict === 'klag' ? 'Claude anbefaler at klage' : 'tjek vurderingen'} – fristen er ${dkDate(v.deadline)}`, 'act', 'goPapers', v.verdict === 'klag' ? '' : 'opt']); } catch (e){}
  try { if (efsKids().length && efsLine(b) && !efsSim() && efsCard(b)) items.push(['🎒', 'Skriv saldoen på efterskoleopsparingen, så regner appen efterskoleplanen ud', 'act', 'efsEdit']); } catch (e){}
  try { const kx = window.FBKey && window.FBKey(); if (kx){ const ds = kx.exp ? Math.ceil((new Date(kx.exp + 'T23:59:00') - now) / 864e5) : null;
    if (ds == null) items.push(['🔑', 'Skriv, hvornår GitHub-nøglen på denne enhed udløber, så minder appen jer om det i tide', 'act', 'keyExp']);
    else if (ds < 0) items.unshift(['🔑', `GitHub-nøglen udløb ${dkDate(kx.exp)} – lav en ny, ellers synkroniseres der ikke. Har I skiftet den, så ret datoen`, 'act', 'keyExp']);
    else if (ds <= 30) items[ds <= 7 ? 'unshift' : 'push'](['🔑', `GitHub-nøglen udløber ${dkDate(kx.exp)} – lav en ny inden da, ellers stopper synkroniseringen`, 'act', 'keyExp']); } } catch (e){}
  const pend = b.linked ? pendingFromPrev(S.year).length : 0;
  if (pend) items.push(['🔄', `${pend} ændring${pend > 1 ? 'er' : ''} fra ${+S.year - 1} venter på din godkendelse`, 'act', 'syncReview']);
  const nx = S.years[String(+b.year + 1)];
  if (nx && nx.linked){ const p2 = pendingFromPrev(String(+b.year + 1)).length; if (p2) items.push(['🔄', `${p2} ændring${p2 > 1 ? 'er' : ''} i år venter på at komme med i ${+b.year + 1}`, 'year', String(+b.year + 1)]); }
  return items;
}
const REM_LOW = ['🧹', '📋', '🔌', '🔄', '🎒', '🏡', '📄', '📈', '🧒'];
/* Huskelisten deles i "skal gøres" (hi/lo) og "muligheder" (opt), som kan skjules */
const remKey = x => x[0] + '|' + String(x[1]).replace(/\d[\d.,]*/g, '#').slice(0, 140);
const remHideMap = () => Object.assign({}, (S.hh || {}).remHide);
const remHidden = (h, x) => { const v = h[remKey(x)]; return v === 'always' || (!!v && v > todayStr()); };
function remSplit(b, yeShown){
  const all = reminderItems(b).filter(x => !(yeShown && x[3] === 'goYE')), h = remHideMap();
  const must = all.filter(x => x[4] !== 'opt'), opt = all.filter(x => x[4] === 'opt');
  return {hi: must.filter(x => !REM_LOW.includes(x[0])), lo: must.filter(x => REM_LOW.includes(x[0])), opt: opt.filter(x => !remHidden(h, x)), hidden: opt.filter(x => remHidden(h, x))};
}
const remOptRow = x => `<div class="remopt">${remRow(x)}<div class="remhide"><button class="linkb" data-act="remHide" data-k="${esc(remKey(x))}" data-d="1">Ikke nu</button> · <button class="linkb" data-act="remHide" data-k="${esc(remKey(x))}" data-d="0">Ikke for os</button></div></div>`;
const remHidRow = (x, h) => { const v = h[remKey(x)]; return `<div class="idea" style="padding:8px 0;display:flex;gap:10px;align-items:center"><span aria-hidden="true">${x[0]}</span><span style="flex:1" class="muted">${esc(x[1])} · ${v === 'always' ? 'skjult' : 'skjult til ' + dkDate(v)}</span><button class="btn small ghost" data-act="remShow" data-k="${esc(remKey(x))}">Vis igen</button></div>`; };
function remOptHtml(opt, hidden, inModal){
  if (!opt.length && !hidden.length) return ''; const h = remHideMap();
  const body = opt.map(remOptRow).join('') + (hidden.length ? `<details class="fold" style="margin-top:6px"><summary>Skjulte (${hidden.length})</summary>${hidden.map(x => remHidRow(x, h)).join('')}</details>` : '');
  const sum = `💡 ${opt.length ? opt.length + ' mulighed' + (opt.length > 1 ? 'er' : '') : 'Ingen muligheder lige nu'} <span class="muted" style="font-weight:400">– kan I gøre, hvis I vil</span>`;
  return inModal ? `<h3 style="margin:14px 0 2px">${sum}</h3>${body}` : `<details class="fold rem-opt" id="remOptFold" ${store.get('rem.opt') === '1' ? 'open' : ''}><summary>${sum}</summary>${body}</details>`;
}
function remindersHtml(b, yeShown){
  const {hi, lo, opt, hidden} = remSplit(b, yeShown), items = hi.concat(lo); if (!items.length && !opt.length && !hidden.length) return '';
  const show = Math.max(4, hi.length), more = items.length - show, row = remRow;
  return `<div class="card" id="remCard"><h2>Huskeliste ${stBadge(hi.length, hi.length === 1 ? 'skal gøres' : 'skal gøres', 'Intet presserende')}</h2>${items.length ? items.slice(0, show).map(row).join('') : '<p class="muted" style="margin:0">Der er intet, der skal gøres lige nu ✓</p>'}${more > 0 ? `<details class="fold rem-more"><summary>${more} mindre vigtig${more > 1 ? 'e' : 't'}</summary>${items.slice(show).map(row).join('')}</details>` : ''}${remOptHtml(opt, hidden)}</div>`;
}
const remRow = ([ic, t, k, v]) => `<div class="idea" style="padding:8px 0;display:flex;gap:10px;align-items:center"><span aria-hidden="true">${ic}</span><span style="flex:1">${esc(t)}</span>${k === 'href' ? `<a class="btn small" href="${v}">Åbn</a>` : k === 'year' ? `<button class="btn small" data-act="gotoYearReview" data-y="${v}">Gennemse</button>` : k === 'year2' ? `<button class="btn small" data-act="gotoYear" data-y="${v}">Gennemse</button>` : String(v).startsWith('childKnownR:') ? (p => `<button class="btn small" data-act="childKnown" data-c="${p[1]}" data-l="${p[2]}" data-ev="${p[3]}" data-m="${p[4]}">Notér</button>`)(String(v).split(':')) : k === 'btn' ? (p => `<button class="btn small primary" data-act="${p[0]}" data-y="${p[2] || ''}">${esc(p[1])}</button>`)(String(v).split('|')) : `<button class="btn small" data-act="${v}">Åbn</button>`}</div>`;
function remBudget(){ return S.years[String(new Date().getFullYear())] || B(); }
function remindersModal(){
  const b = remBudget(); if (!b) return; const sp = remSplit(b, false), items = sp.hi.concat(sp.lo);
  const nf = window.FBNotify, on = nf && nf.on();
  openModal(`<h2>Huskeliste <span class="hint">${items.length ? items.length + ' skal gøres' : ''}</span></h2>
    ${items.length ? items.map(remRow).join('') : '<p class="muted" style="margin:0">Der er intet, der skal gøres lige nu ✓</p>'}${remOptHtml(sp.opt, sp.hidden, true)}
    <div class="acts">${nf ? `<button class="btn small ghost" data-act="remNotify">${on ? '🔔 Notifikationer er slået til – slå fra' : '🔕 Slå notifikationer til'}</button>` : ''}<span class="sp"></span><button class="btn" data-act="close">Luk</button></div>`, sh => {
    MODAL_ACTS = { remNotify(){ closeModal(); nf.toggle(); } };
    sh.addEventListener('click', ev => { const t = ev.target.closest('[data-act],a[href]'); if (!t || t.dataset.act === 'close' || t.dataset.act === 'remNotify') return;
      if (['trDone', 'surplusDone'].includes(t.dataset.act)) setTimeout(() => { if (!$('#modal').classList.contains('hidden')) remindersModal(); }, 0);
      else closeModal(); });
  });
}
window.FBOpenReminders = () => { if (B()) remindersModal(); };

/* ---------- TOTALOVERBLIK ---------- */
const totOpen = new Set();
function totalCard(b, c, inner){
  const mode = S.totMode || 'months', rc = recCount(b);
  let h = `<div ${inner ? '' : 'class="card"'} id="totCard"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px">${inner ? '<span style="flex:1"></span>' : '<h2 style="margin:0;flex:1">Totaloverblik</h2>'}
    <div class="chips" style="margin:0"><button class="chip ${mode === 'months' ? 'on' : ''}" data-act="totMode" data-k="months">Pr. måned</button><button class="chip ${mode === 'dev' ? 'on' : ''}" data-act="totMode" data-k="dev">Budget mod faktisk</button></div>
    <button class="btn small" data-act="totAll">${totOpen.size ? 'Fold sammen' : 'Vis alle poster'}</button></div>`;
  if (mode === 'months'){
    h += `<div class="tscroll" style="max-height:70vh;overflow:auto"><table class="tot"><thead><tr><th>Kategori / post</th>${MON.map((m, i) => `<th class="${isRec(b, i) ? 'rch' : ''}">${m}${isRec(b, i) ? ' ✓' : ''}</th>`).join('')}<th>I alt</th><th>Gns./md</th></tr></thead><tbody>`;
    for (const cat of b.categories){
      const arr = c.byCat[cat.id], open = totOpen.has(cat.id);
      h += `<tr class="tc" data-act="totToggle" data-c="${cat.id}"><td>${open ? '▾' : '▸'} ${esc(cat.name)}</td>${arr.map(v => `<td class="num">${fmt(v)}</td>`).join('')}<td class="num">${fmt(sum(arr))}</td><td class="num">${fmt(sum(arr) / 12)}</td></tr>`;
      if (open) for (const l of cat.lines){
        if (!sum(l.amounts.map(Math.abs)) && !(l.plan && l.plan.some(v => v))) continue;
        h += `<tr class="tl"><td title="${esc(l.name)}">${esc(l.name)}</td>${l.amounts.map((v, m) => { const dv = l.plan && l.plan[m] != null && +l.plan[m] !== (+v || 0); return `<td class="num ${dv ? 'dv' : ''}" ${dv ? `title="Budget ${fmt(l.plan[m])} · faktisk ${fmt(v)}"` : ''}>${kr0(v)}</td>`; }).join('')}<td class="num">${fmt(sum(l.amounts))}</td><td class="num">${fmt(sum(l.amounts) / 12)}</td></tr>`;
      }
    }
    const row = (lbl, arr, cls, total) => `<tr class="tt"><td>${lbl}</td>${arr.map(v => `<td class="num ${cls && v < 0 ? 'neg' : ''}">${fmt(v)}</td>`).join('')}<td class="num">${total == null ? '' : fmt(total)}</td><td class="num">${total == null ? '' : fmt(total / 12)}</td></tr>`;
    h += row('Indtægter i alt', c.inc, false, c.incT) + row('Udgifter i alt', c.exp, false, c.expT) + row('Resultat', c.inc.map((v, m) => v - c.exp[m]), true, c.res) + row('Saldo ultimo', c.end, true, null);
    h += `</tbody></table></div><p class="muted" style="font-size:12px;margin:8px 0 0">Tryk på en kategori for at se posterne. Gule felter er rettet ved afstemning (hold musen over for budgettallet).</p>`;
  } else {
    if (!rc) return h + '<p class="muted" style="margin:0">Ingen måneder er afstemt endnu. <a href="#afstem">Afstem den første måned</a>.</p></div>';
    const R2 = l => { let p = 0, a = 0, rest = 0, orig = 0; for (let m = 0; m < 12; m++){ const v = +l.amounts[m] || 0, pl = planOf(l, m); orig += pl; if (isRec(b, m)){ p += pl; a += v; } else rest += v; } return {p, a, rest, orig, exp: a + rest}; };
    const sumR = rs => rs.reduce((o, r) => ({p: o.p + r.p, a: o.a + r.a, rest: o.rest + r.rest, orig: o.orig + r.orig, exp: o.exp + r.exp}), {p: 0, a: 0, rest: 0, orig: 0, exp: 0});
    const months = MON.filter((_, i) => isRec(b, i)).join(', ');
    h += `<p class="muted" style="margin:0 0 8px;font-size:13px">Afstemte måneder: ${months}. Plus = mere end budgetteret.</p><div class="tscroll"><table class="tot"><thead><tr><th>Kategori / post</th><th>Budget (afstemt)</th><th>Faktisk</th><th>Afvigelse</th><th>Resten af året</th><th>Oprindeligt helår</th><th>Forventet helår</th></tr></thead><tbody>`;
    let ti = null, te = null;
    for (const cat of b.categories){
      const rs = cat.lines.map(l => ({l, r: R2(l)})), t = sumR(rs.map(x => x.r)), open = totOpen.has(cat.id), inc = cat.type === 'income';
      if (inc) ti = ti ? sumR([ti, t]) : t; else te = te ? sumR([te, t]) : t;
      const dv = r => { const d = r.a - r.p; return d ? devTxt(d, cat.type) : '<span class="muted">–</span>'; };
      h += `<tr class="tc" data-act="totToggle" data-c="${cat.id}"><td>${open ? '▾' : '▸'} ${esc(cat.name)}</td><td class="num">${fmt(t.p)}</td><td class="num">${fmt(t.a)}</td><td class="num">${dv(t)}</td><td class="num">${fmt(t.rest)}</td><td class="num">${fmt(t.orig)}</td><td class="num">${fmt(t.exp)}</td></tr>`;
      if (open) rs.forEach(({l, r}) => { if (!r.orig && !r.exp) return; h += `<tr class="tl"><td title="${esc(l.name)}">${esc(l.name)}</td><td class="num">${fmt(r.p)}</td><td class="num">${fmt(r.a)}</td><td class="num">${dv(r)}</td><td class="num">${fmt(r.rest)}</td><td class="num">${fmt(r.orig)}</td><td class="num">${fmt(r.exp)}</td></tr>`; });
    }
    ti = ti || {p: 0, a: 0, rest: 0, orig: 0, exp: 0}; te = te || {p: 0, a: 0, rest: 0, orig: 0, exp: 0};
    const res = {p: ti.p - te.p, a: ti.a - te.a, rest: ti.rest - te.rest, orig: ti.orig - te.orig, exp: ti.exp - te.exp};
    const tr = (lbl, r, type) => `<tr class="tt"><td>${lbl}</td><td class="num">${fmt(r.p)}</td><td class="num">${fmt(r.a)}</td><td class="num">${devTxt(r.a - r.p, type)}</td><td class="num">${fmt(r.rest)}</td><td class="num">${fmt(r.orig)}</td><td class="num">${fmt(r.exp)}</td></tr>`;
    h += tr('Indtægter i alt', ti, 'income') + tr('Udgifter i alt', te, 'expense') + tr('Resultat', res, 'income') + `</tbody></table></div>`;
  }
  return h + '</div>';
}

/* ---------- NEW YEAR ---------- */
/* Kendte prisændringer: l.next = {year, kind: 'amt'|'pct', val, from: 1-12} */
const knownChange = (l, y) => l.next && y && +l.next.year === +y && l.next.val !== '' && l.next.val != null && !isNaN(+l.next.val) && (l.next.kind !== 'pct' || +l.next.val !== 0) ? l.next : null;
const knownLabel = kn => 'Kendt ændring: ' + (kn.kind === 'pct' ? (kn.val >= 0 ? '+' : '') + String(kn.val).replace('.', ',') + ' %' : fmt(kn.val) + ' kr pr. betaling') + ((+kn.from || 1) > 1 ? ' fra ' + MONL[+kn.from - 1] : '') + (+kn.f ? ' · ' + (FREQS.find(x => x[0] === +kn.f) || [0, ''])[1].toLowerCase() : '');
/* Forsikringer med månedlig betaling har årlige afgifter i enkelte måneder (fx miljøbidrag og garantifond ved første opkrævning, naturskadeafgift i januar).
   De hører til den måned og må ikke blive til en ny fast pris. Returnerer {base, fee[12]} eller null. */
function insFees(l, l0){
  const a = l.amounts.map(v => +v || 0); if (a.some(v => v <= 0)) return null;
  const pl = l0 && l0.plan && l0.plan[11] != null ? +l0.plan[11] : a[11], fee = Array(12).fill(0), ok = (x, b) => x > 1 && x <= b * .35;
  if (ok(a[0] - a[1], a[1])) fee[0] = a[0] - a[1];
  for (let m = 1; m < 11; m++) if (ok(a[m] - a[m + 1], a[m + 1]) && a[m] > a[m - 1]) fee[m] = a[m] - a[m + 1];
  if (ok(pl - a[10], a[10])) fee[11] = pl - a[10];
  return fee.some(Boolean) ? {base: a[11] - fee[11], fee} : null;
}
function rollLine(l, cat, o){
  const i = info(l); let a = i.a.slice(); const notes = [];
  if (o.resetOneOff && l.oneOff) return {amounts: Array(12).fill(0), notes: ['Engangspost nulstillet']};
  const kn = knownChange(l, o.year);
  if (kn){
    const base = rollLine(Object.assign({}, l, {next: null}), cat, Object.assign({}, o, {index: 0, skipNp: true}));
    const f = Math.max(1, Math.min(12, +kn.from || 1)) - 1, v = +kn.val;
    const monthly = i.nz.length >= 10 || (i.nz.length >= 2 && l.amounts[11] && l.amounts[10] && i.nz[i.nz.length - 1] === i.nz[i.nz.length - 2]);
    let b2 = base.amounts.slice();
    if (kn.kind === 'pct') b2 = b2.map((x, k) => k >= f ? Math.round(x * (1 + v / 100)) : x);
    else if (+kn.f) b2 = b2.map((x, k) => k >= f ? ((k - f) % +kn.f === 0 ? v : 0) : x);
    else if (monthly || !i.nz.length) b2 = b2.map((x, k) => k >= f ? v : x);
    else { const hit = b2.some((x, k) => x && k >= f); b2 = b2.map((x, k) => x && (k >= f || !hit) ? v : x); }
    return {amounts: b2, notes: [knownLabel(kn)], review: base.review || []};
  }
  if (l.keep) return {amounts: a, notes: []};
  const np = o.year && !o.skipNp ? nextPrice(l, o.year) : null;
  if (np && np.monthly){
    const monthly = i.nz.length >= 10 || (i.nz.length >= 2 && l.amounts[11] && l.amounts[10] && i.nz[i.nz.length - 1] === i.nz[i.nz.length - 2]);
    a = monthly ? Array(12).fill(np.monthly) : a.map(v => v ? np.monthly : 0);
    return {amounts: a, notes: ['Ny pris ' + fmt(np.monthly) + ' kr/md fra ' + (np.src === 'note' ? 'note' : 'police')], review: []};
  }
  const variable = i.distinct.length > 3;
  if (o.latest && cat.type === 'insurance' && !l.oneOff && l.avg !== true){
    const py = S.years[String(o.year - 1)], h0 = py && findLineIn(py, l.id), x = insFees(l, h0 && h0.l);
    if (x){ const f = o.index ? 1 + o.index / 100 : 1; return {amounts: x.fee.map(v => Math.round(x.base * f) + v), notes: ['Pris ' + fmt(x.base) + ' kr/md + årlige afgifter i ' + x.fee.map((v, m) => v ? MON[m].toLowerCase() : '').filter(Boolean).join(', ')].concat(o.index ? ['+' + String(o.index).replace('.', ',') + ' %'] : []), review: []}; }
  }
  if (!l.oneOff && i.total > 0 && (l.avg === true || (l.avg !== false && o.avgVar && variable && i.nz.length >= 6 && cat.type === 'expense'))){
    let per = Math.round(i.total / 12); const nts = [`Gennemsnit: ${fmt(i.total)} ÷ 12`];
    if (o.index && o.indexVar){ per = Math.round(per * (1 + o.index / 100)); nts.push('+' + String(o.index).replace('.', ',') + ' %'); }
    return {amounts: Array(12).fill(per), notes: nts, review: []};
  }
  if (o.latest && cat.type !== 'loan' && cat.type !== 'income' && !l.oneOff && a[11]){
    let k = 11, run = 0; const v = a[11]; while (k >= 0 && a[k] === v){ run++; k--; }
    if (run >= 2 && run < 12 && a.slice(0, k + 1).every(x => !x)) return {amounts: Array(12).fill(v), notes: ['Startet i løbet af året – månedlig hele året'], review: []};
  }
  if (o.latest && cat.type !== 'loan' && cat.type !== 'income' && !variable && i.distinct.length >= 2 && i.nz.length >= 2){
    const lastTwoEq = i.nz.length >= 2 && i.nz[i.nz.length - 1] === i.nz[i.nz.length - 2];
    if (i.nz.length === 12 || lastTwoEq){ a = a.map(v => v ? i.last : 0); notes.push('Seneste pris (' + fmt(i.last) + ') brugt'); }
  }
  // Kvartals-/terminsbetalinger (fx realkredit), der har skiftet niveau: de to seneste er næsten ens, så de er den aktuelle pris
  if (o.latest && cat.type !== 'income' && variable && !l.oneOff && i.nz.length >= 3 && i.nz.length <= 6){
    const nz = i.nz, z = nz[nz.length - 1], q = nz[nz.length - 2], mx = Math.max(...nz), mn = Math.min(...nz);
    if (Math.abs(z - q) <= z * .005 && (mx - mn) <= mx * .2){ a = a.map(v => v ? z : 0); notes.push('Seneste ydelse (' + fmt(z) + ') brugt'); }
  }
  if (o.latest && cat.type === 'income' && i.nz.length === 12 && i.distinct.length >= 2){ a = a.map(() => i.last); notes.push('Seneste beløb brugt'); }
  if (o.index && ['expense', 'insurance'].includes(cat.type) && !variable){ a = a.map(v => Math.round(v * (1 + o.index / 100))); notes.push('+' + String(o.index).replace('.', ',') + ' %'); }
  if (o.index && ['expense', 'insurance'].includes(cat.type) && variable && o.indexVar){ a = a.map(v => Math.round(v * (1 + o.index / 100))); notes.push('+' + String(o.index).replace('.', ',') + ' %'); }
  const review = [];
  if (cat.type === 'loan' && i.distinct.length > 1) review.push('Lån med skiftende ydelse – slutter det?');
  if (i.nz.length >= 2 && i.nz.length <= 4 && l.amounts[11] && l.amounts[10] && !l.amounts[0] && i.distinct.length <= 2) review.push('Ser ud til at være skiftet til månedlig betaling');
  return {amounts: a, notes, review};
}
function buildNextYear(from, o){
  o = Object.assign({}, o, {year: +from.year + 1});
  const nb = clone(from); nb.year = from.year + 1; nb.reconciled = ''; nb.rec = Array(12).fill(false); nb.bank = {}; delete nb.imp;
  nb.categories.forEach(c => c.lines.forEach(l => delete l.plan));
  const changes = [];
  nb.categories.forEach((cat, ci) => cat.lines.forEach((l, li) => {
    const src0 = from.categories[ci].lines[li];
    const src = src0.freedAdd && src0.freedAdd.length ? Object.assign({}, src0, {amounts: src0.amounts.map((v, m) => (+v || 0) - src0.freedAdd.reduce((a, f) => a + (m >= f.m ? f.amt : 0), 0))}) : src0;
    const r = rollLine(src, from.categories[ci], o);
    l.amounts = r.amounts;
    const a = sum(src.amounts), n = sum(r.amounts);
    if (a !== n || (r.review && r.review.length)) changes.push({cat: cat.name, name: l.name, a, n, notes: r.notes, review: r.review || []});
  }));
  nb.categories.forEach(cat => {
    if (!resetsYearly(cat)) return;
    const src = from.categories.find(c => c.id === cat.id) || {lines: []}, keep = [];
    cat.lines.forEach(l => {
      const a = sum((src.lines.find(x => x.id === l.id) || {amounts: []}).amounts);
      for (let k = changes.length - 1; k >= 0; k--) if (changes[k].cat === cat.name && changes[k].name === l.name) changes.splice(k, 1);
      if (isFixedPost(l)){ l.amounts = Array(12).fill(0); keep.push(l); if (a) changes.push({cat: cat.name, name: l.name, a, n: 0, notes: ['Fast post – starter på 0 kr'], review: []}); }
      else changes.push({cat: cat.name, name: l.name, a, n: 0, notes: [`Fjernes – ${cat.name} nulstilles ved nyt år`], review: []});
    });
    if (/diverse/i.test(cat.name)) FIXED_DEFAULT.forEach(n => { if (!keep.some(l => norm(l.name) === norm(n))) keep.push({id: slug(n) + (keep.some(l => l.id === slug(n)) ? '-2' : ''), name: n, amounts: Array(12).fill(0), keepInReset: true}); });
    cat.lines = keep;
  });
  nb.startBalance = o.carry ? Math.round(calc(from).endBal) : (from.startBalance || 0);
  const adv = deficitAdvice(nb, 0); let raised = null;
  if (adv && o.raise && adv.tl.length){
    const ids = adv.tl.map(l => l.id);
    nb.categories.forEach(c => c.lines.forEach(l => { if (ids.includes(l.id)){ l.amounts = l.amounts.map(v => (+v || 0) + adv.per); const ch = changes.find(x => x.name === l.name); const note = `+${fmt(adv.per)} kr/md for at undgå underskud`; if (ch){ ch.n = sum(l.amounts); ch.notes.push(note); } else changes.push({cat: c.name, name: l.name, a: sum(from.categories.find(fc => fc.id === c.id).lines.find(fl => fl.id === l.id).amounts), n: sum(l.amounts), notes: [note], review: []}); } }));
    raised = adv;
  }
  // slutdatoer
  const chg = (cat, l, note) => { const e = changes.find(x => x.cat === cat.name && x.name === l.name); if (e){ e.n = sum(l.amounts); e.notes.push(note); } else { const s0 = findLineIn(from, l.id); changes.push({cat: cat.name, name: l.name, a: s0 ? sum(s0.l.amounts) : 0, n: sum(l.amounts), notes: [note], review: []}); } };
  nb.categories.forEach(c => c.lines.forEach(l => delete l.freedAdd));
  nb.categories.forEach(c => { c.lines = c.lines.filter(l => { const e = ymParse(l.endDate); if (!e) return true;
    if (e.y < nb.year){ const k = changes.findIndex(x => x.cat === c.name && x.name === l.name); if (k >= 0) changes.splice(k, 1); const s0 = findLineIn(from, l.id); changes.push({cat: c.name, name: l.name, a: s0 ? sum(s0.l.amounts) : 0, n: 0, notes: ['Slut – sidste betaling ' + ymLabel(l.endDate)], review: []}); return false; }
    if (e.y === nb.year && e.m < 11 && l.amounts.slice(e.m + 1).some(v => +v)){ for (let m = e.m + 1; m < 12; m++) l.amounts[m] = 0; chg(c, l, 'Slutter efter ' + MONL[e.m]); }
    return true; }); });
  // frigjorte penge
  for (const {l: s0} of allLines(from)){
    const e = ymParse(s0.endDate); if (!e || !s0.freedTo || (e.y !== nb.year && e.y !== nb.year - 1)) continue;
    const amt = Math.round(monthlyEq(s0)), m0 = e.y === nb.year ? e.m + 1 : 0; if (!amt || m0 > 11) continue;
    const add = (hit, a) => { for (let m = m0; m < 12; m++) hit.l.amounts[m] = (+hit.l.amounts[m] || 0) + a; if (e.y === nb.year) hit.l.freedAdd = (hit.l.freedAdd || []).concat({from: s0.id, m: m0, amt: a}); };
    if (s0.freedTo.startsWith('save:')){ const hit = findLineIn(nb, s0.freedTo.slice(5)); if (hit){ add(hit, amt); chg(hit.c, hit.l, `+${fmt(amt)} kr/md frigjort fra ${s0.name}`); } }
    else if (s0.freedTo === 'lower'){ const tl = incTransfers(nb); if (tl.length){ const per = Math.round(amt / tl.length); tl.forEach(l => { const hit = findLineIn(nb, l.id); add(hit, -per); chg(hit.c, hit.l, `−${fmt(per)} kr/md (${s0.name} er betalt ud)`); }); } }
  }
  nb.categories.forEach(c => { c.lines = c.lines.filter(l => { if (l.ends && +l.ends < +nb.year){ const k = changes.findIndex(x => x.cat === c.name && x.name === l.name); if (k >= 0) changes.splice(k, 1); const src = findLineIn(from, l.id); changes.push({cat: c.name, name: l.name, a: src ? sum(src.l.amounts) : 0, n: 0, notes: ['Udgået – fjernes'], review: []}); return false; } return true; }); });
  nb.categories.forEach(c => c.lines.forEach(l => { if (l.next && +l.next.year <= +nb.year) delete l.next; delete l.endBackup; })); delete nb.cleanSeen; delete nb.draft; delete nb.reportSeen;
  nb.linked = true; nb.startAuto = !!o.carry; nb.removed = [];
  nb.rollOpts = {avgVar: !!o.avgVar, latest: !!o.latest, resetOneOff: !!o.resetOneOff, index: o.index || 0, indexVar: !!o.indexVar, raise: !!o.raise, carry: !!o.carry};
  nb.categories.forEach(c => c.lines.forEach(l => { l.auto = l.amounts.slice(); }));
  return {nb, changes, adv, raised};
}
const findLineIn = (bb, id) => { for (const c of bb.categories){ const l = c.lines.find(x => x.id === id); if (l) return {c, l}; } return null; };
function syncFromPrev(y){
  const b = S.years[y], prev = S.years[String(+y - 1)]; if (!b || !prev || !b.linked) return null;
  const {nb} = buildNextYear(prev, b.rollOpts || {latest: true, resetOneOff: true});
  const removed = new Set(b.removed || []), changed = [];
  for (const nc of nb.categories) for (const nl of nc.lines){
    if (removed.has(nl.id)) continue;
    const cur = findLineIn(b, nl.id);
    if (!cur){
      if (nl.oneOff || !nl.amounts.some(v => +v)) continue;
      let cat = b.categories.find(c => c.id === nc.id); if (!cat){ cat = {id: nc.id, name: nc.name, type: nc.type, lines: []}; b.categories.push(cat); }
      const add = clone(nl); delete add.plan; cat.lines.push(add); changed.push(nl.name); continue;
    }
    const l = cur.l; if (!l.auto) continue; let ch = false;
    for (let m = 0; m < 12; m++){
      if (isRec(b, m)) continue;
      const a = +l.amounts[m] || 0, au = +l.auto[m] || 0, n = +nl.amounts[m] || 0;
      if (n === au) continue;
      if (a === au){ l.amounts[m] = n; l.auto[m] = n; ch = true; }
      else if (a === n){ l.auto[m] = n; }
    }
    if (ch) changed.push(l.name);
  }
  return {changed};
}
function pendingFromPrev(y){
  const b = S.years[y], prev = S.years[String(+y - 1)]; if (!b || !prev || !b.linked) return [];
  const {nb} = buildNextYear(prev, b.rollOpts || {}); const out = [];
  for (const nc of nb.categories) for (const nl of nc.lines){
    const cur = findLineIn(b, nl.id); if (!cur || !cur.l.auto) continue; const l = cur.l, ms = [];
    for (let m = 0; m < 12; m++){ if (isRec(b, m)) continue; const a = +l.amounts[m] || 0, au = +l.auto[m] || 0, n = +nl.amounts[m] || 0; if (a !== au && n !== au && n !== a) ms.push(m); }
    if (ms.length) out.push({l, nl, ms, cat: cur.c});
  }
  return out;
}
const syncT = {};
function scheduleSync(ny){
  if (!S.years[ny] || !S.years[ny].linked) return;
  clearTimeout(syncT[ny]); syncT[ny] = setTimeout(() => { const r = syncFromPrev(ny); if (r && r.changed.length){ saveYear(ny); toast(`Budget ${ny} er opdateret automatisk: ${r.changed.slice(0, 3).join(', ')}${r.changed.length > 3 ? ` og ${r.changed.length - 3} mere – se “Versionshistorik” under Budget` : ''}`); softRender(); } }, 900);
}
function syncReviewModal(){
  const y = S.year, b = B(), list = pendingFromPrev(y); if (!list.length){ toast('Ingen ventende ændringer'); return; }
  openModal(`<h2>Ændringer fra ${+y - 1}</h2><p class="muted" style="margin:0 0 12px">Disse poster er ændret i ${+y - 1}, men du har selv rettet dem i ${y}. Sæt hak ved dem, der skal opdateres – resten beholder dine tal.</p>
    <div class="tscroll"><table class="t"><thead><tr><th>Post</th><th>Dine tal ${y}</th><th>Nye tal</th><th>Opdatér</th></tr></thead><tbody>
    ${list.map((x, i) => { const nw = x.l.amounts.map((v, m) => x.ms.includes(m) ? +x.nl.amounts[m] || 0 : +v || 0); return `<tr><td>${esc(x.l.name)}<span class="muted" style="font-size:11px"> · ${x.ms.map(m => MON[m]).join(', ')}</span></td><td class="num">${fmt(sum(x.l.amounts))}</td><td class="num">${fmt(sum(nw))}</td><td><input type="checkbox" data-sri="${i}" aria-label="Opdatér ${esc(x.l.name)}"></td></tr>`; }).join('')}
    </tbody></table></div>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Senere</button><button class="btn primary" data-act="srGo">Gem valg</button></div>`, sheet => {
    MODAL_ACTS = { srGo(){ $$('[data-sri]', sheet).forEach(cb => { const x = list[+cb.dataset.sri]; x.ms.forEach(m => { const n = +x.nl.amounts[m] || 0; if (cb.checked) x.l.amounts[m] = n; x.l.auto[m] = n; }); }); saveYear(y); closeModal(); render(); toast('Budget ' + y + ' er opdateret ✓'); } };
  });
}
function newYearModal(){
  const from = B(); if (!from) return;
  const ny = +S.year + 1, exists = !!S.years[String(ny)];
  const o = {latest:true, resetOneOff:true, index:0, indexVar:false, carry:true, raise:true, avgVar:true};
  const draw = () => {
    const {nb, changes, adv, raised} = buildNextYear(from, o); const c0 = calc(from), c1 = calc(nb);
    $('#nyPrev').innerHTML = `<div class="tiles t3">${tile('Indtægter ' + ny, kr(c1.incT), (c1.incT - c0.incT >= 0 ? '+' : '') + fmt(c1.incT - c0.incT) + ' vs. ' + S.year)}${tile('Udgifter ' + ny, kr(c1.expT), (c1.expT - c0.expT >= 0 ? '+' : '') + fmt(c1.expT - c0.expT) + ' vs. ' + S.year)}${tile('Resultat ' + ny, kr(c1.res), 'startsaldo ' + kr(nb.startBalance))}</div>
      ${adv ? `<div class="banner warn">⚠ Uden justering giver ${ny} et resultat på ${kr(-adv.def)} (målet er 0). ${adv.tl.length ? `Forslag: <b>+${kr(adv.per)} pr. person pr. måned</b> på overførslerne. <label class="chk" style="margin-top:6px"><input type="checkbox" id="oRaise" ${o.raise ? 'checked' : ''}><span>Læg forhøjelsen ind automatisk</span></label>` : ''}</div>` : ''}
      <h4 style="margin:6px 0">Ændrede poster (${changes.length})</h4>
      <div class="tscroll"><table class="t"><thead><tr><th>Post</th><th>${S.year}</th><th>${ny}</th><th style="text-align:left">Hvorfor</th></tr></thead><tbody>
      ${changes.map(x => `<tr><td>${esc(x.name)}<span class="muted" style="font-size:11px"> · ${esc(x.cat)}</span></td><td class="num">${fmt(x.a)}</td><td class="num">${fmt(x.n)}</td><td style="text-align:left;white-space:normal;min-width:160px">${esc(x.notes.join(', '))}${x.review.length ? ' <span class="badge warn">⚠ ' + esc(x.review.join(', ')) + '</span>' : ''}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Ingen ændringer – året kopieres 1:1.</td></tr>'}
      </tbody></table></div>`;
    MODAL_ACTS.nyCreate = () => {
      const doIt = () => { S.years[String(ny)] = nb; saveYear(String(ny)); S.year = String(ny); store.set('budget.year', S.year); closeModal(); location.hash = 'budget'; render(); toast('Budget ' + ny + ' er oprettet – gennemgå de markerede poster.'); };
      exists && !S.years[String(ny)].draft ? confirmModal(`Der findes allerede et budget for ${ny}. Vil du overskrive det?`, 'Overskriv', doIt) : doIt();
    };
  };
  openModal(`<h2>Nyt budget for ${ny}</h2><p class="muted" style="margin:0 0 12px">Bygger på de registrerede beløb i ${esc(S.year)}${recCount(from) ? ' (' + recCount(from) + ' afstemte måneder)' : ''} og kendte nye priser fra noter og forsikringer. Retter du senere i ${esc(S.year)}, opdateres ${ny} automatisk – dog ikke poster, du selv har rettet i ${ny}.</p>
    ${exists ? (S.years[String(ny)].draft ? `<div class="banner">Udkastet til ${ny} bliver erstattet af det, du vælger her.</div>` : `<div class="banner err">Der findes allerede et budget for ${ny} – det bliver overskrevet.</div>`) : ''}
    <label class="chk"><input type="checkbox" id="oLatest" checked><span><b>Brug seneste pris</b> for faste poster, der har ændret sig i løbet af året (fx forsikringer der steg i december, nyt mobilabonnement, højere overførsler)</span></label>
    <label class="chk"><input type="checkbox" id="oAvg" checked><span><b>Svingende forbrug som gennemsnit</b> – fx benzin, el og opladning: årets total ÷ 12 hver måned (kan slås til/fra pr. post)</span></label>
    <label class="chk"><input type="checkbox" id="oOne" checked><span><b>Nulstil engangsposter</b> (ekstra indbetalinger m.m.). Diverse nulstilles altid – kun Renter og Regulering bevares, med 0 kr.</span></label>
    <label class="chk"><input type="checkbox" id="oCarry" checked><span><b>Startsaldo</b> følger saldo ultimo december ${esc(S.year)} (nu ${kr(calc(from).endBal)}) – også når den ændrer sig</span></label>
    <div class="inline" style="margin:8px 0"><label class="field" style="max-width:220px">Generel prisregulering af udgifter (%)<input class="inp num" id="oIdx" inputmode="decimal" value="0"></label>
    <label class="chk" style="flex:1"><input type="checkbox" id="oIdxVar"><span>Også forbrugsposter med svingende beløb (el, benzin, opladning)</span></label></div>
    <p class="muted" style="font-size:12.5px;margin:0 0 10px">Lån, opsparing og indtægter reguleres ikke med procentsatsen.</p>
    <p style="margin:0 0 10px;font-size:14px">${(n => n ? `↗ <b>${n} kendte prisændring${n > 1 ? 'er' : ''}</b> bliver brugt.` : 'Ingen kendte prisændringer noteret.')(allLines(from).filter(({l}) => knownChange(l, ny)).length)} <button class="btn small ghost" data-act="nyKnown">Notér / ret prisændringer</button></p>
    <div id="nyPrev"></div>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="nyCreate">Opret ${ny}</button></div>`, sheet => {
    MODAL_ACTS = {};
    sheet.addEventListener('input', () => { o.latest = $('#oLatest').checked; o.resetOneOff = $('#oOne').checked; o.carry = $('#oCarry').checked; o.index = parseNum($('#oIdx').value); o.indexVar = $('#oIdxVar').checked; o.avgVar = $('#oAvg').checked; if ($('#oRaise')) o.raise = $('#oRaise').checked; draw(); });
    draw();
  }, true);
}

/* ---------- SAVINGS ---------- */
const svItem = id => (S.sv.items[id] || (S.sv.items[id] = {status:'ny', realized:0}));
function analyze(b){
  const out = [], c = calc(b), prev = prevBudget();
  const L = allLines(b);
  // 1 price rises within the year
  for (const {l, c: cat} of L){
    if (['income', 'savings', 'loan'].includes(cat.type) || riseOk(l)) continue;
    const i = info(l), np = cat.type === 'insurance' ? nextPrice(l) : null;
    if (np && i.base){ i.last = np.monthly; i.distinct = [i.base, np.monthly]; }
    if (i.distinct.length < 2 || i.distinct.length > 3 || i.nz.length < 2) continue;
    if (!np && i.nz.length > 4 && i.nz[i.nz.length - 2] !== i.last) continue; // et enkelt beløb til sidst (fx årlige afgifter i december) er ikke en ny pris
    if (i.last > i.base * 1.03 && i.last - i.base >= 10){
      const extra = (i.last - i.base) * (np ? 12 : i.nz.length), p = (i.last / i.base - 1) * 100;
      const ins = cat.type === 'insurance';
      let txt = np ? `Prisen stiger fra ${fmt(i.base)} til ${fmt(i.last)} kr/md${np.year ? ' pr. 1/1 ' + np.year : ''} (${pct(p)}). Det koster ca. ${kr(extra)} ekstra om året.` : `Prisen er steget fra ${fmt(i.base)} til ${fmt(i.last)} kr pr. betaling (${pct(p)}). Det koster ca. ${kr(extra)} ekstra om året.`;
      if (ins) txt += ' Indhent tilbud fra andre selskaber, og brug dem til at forhandle med jeres nuværende selskab.';
      else if (/mobil|telefon/i.test(l.name)) txt += ' Tjek hvad abonnementet indeholder – er der afbetaling på telefoner, der snart er betalt? Sammenlign med andre selskaber; rene abonnementer kan ofte fås billigere.';
      else txt += ' Tjek om stigningen er en varig prisændring, og om der findes billigere alternativer.';
      out.push({id: 'rise:' + l.id, rise: true, icon: ins ? '🛡' : '📈', title: `${l.name} er steget ${pct(p)}`, text: txt, pot: extra, act: ins ? 'forsikringer' : null});
    }
  }
  // 2 yearly deficit
  const adv = deficitAdvice(b);
  if (adv) out.push({id: 'deficit', icon: '⚠', title: `Årets resultat bliver ${kr(-adv.def)} (mål 0)`, text: adv.months ? `Forhøj den månedlige overførsel med ${kr(adv.per)} pr. person fra ${MONL[adv.from]} (${kr(adv.total)} i alt pr. måned), eller find besparelser på ca. ${kr(adv.def)}.` : 'Året er afsluttet – tag højde for underskuddet i næste års budget.', pot: null, raise: !!(adv.months && adv.tl.length), top: true});
  // 2b overspend in reconciled months
  for (const {l, c: cat} of L){
    if (cat.type === 'income' || !l.plan) continue;
    let p = 0, a = 0; const ms = [];
    for (let m = 0; m < 12; m++) if (isRec(b, m) && l.plan[m] != null){ p += +l.plan[m] || 0; a += +l.amounts[m] || 0; if ((+l.amounts[m] || 0) > (+l.plan[m] || 0)) ms.push(MONL[m]); }
    const adjusted = Object.values((S.finds || {}).items || {}).some(f => f.status === 'godkendt' && f.lineId === l.id && +f.year === +b.year); // budgettet for resten af året er allerede rettet
    if (!adjusted && a - p > Math.max(200, p * 0.1)) out.push({id: 'over:' + l.id, icon: '🔎', title: `${l.name}: ${kr(a - p)} over budget`, text: `I de afstemte måneder er der brugt ${kr(a)} mod budgetteret ${kr(p)} (${ms.join(', ')}). Er det en varig stigning, så justér budgettet for resten af året – ellers find årsagen.`, pot: null, act: cat.type === 'insurance' ? 'forsikringer' : null});
  }
  // 3 duplicate child insurance
  const kids = {};
  L.filter(x => x.c.type === 'insurance').forEach(({l}) => { const m = l.name.match(/forsikring\s+([A-ZÆØÅ][\wæøå]+)\s*\(/i); if (m) (kids[m[1]] = kids[m[1]] || []).push(l); });
  for (const [kid, arr] of Object.entries(kids)) if (arr.length > 1){
    const each = sum(arr[0].amounts);
    out.push({id: 'kid:' + slug(kid), icon: '🧒', title: `${arr.length} forsikringer på ${kid}`, text: `Både ${arr.map(l => esc(l.name.split(' ')[0])).join(' og ')} betaler en børneforsikring på ${kid} (${kr(each)} hver). Tjek om de dækker det samme – ofte er én børneulykkes-/sygdomsforsikring nok, eller børnene kan være dækket af familiens ulykkesforsikring.`, pot: sum(arr.slice(1).map(l => sum(l.amounts)))});
  }
  // 4 overlapping health/accident
  const hasUlykke = L.find(x => /ulykke/i.test(x.l.name)), hasSund = L.find(x => /sundhed/i.test(x.l.name)), hasSyg = L.find(x => /syg(e)?sikring|sygeforsikring/i.test(x.l.name));
  const covOk = k => !!(coverData().ok || {})[k];
  if (hasUlykke && (hasSund || hasSyg) && !covOk('sundhed')) out.push({id: 'overlap-health', icon: '🩺', title: 'Mulig dobbeltdækning på sundhed og ulykke', text: `I har ${[hasUlykke, hasSund, hasSyg].filter(Boolean).map(x => esc(x.l.name) + ' (' + kr(sum(x.l.amounts)) + ')').join(', ')}. Tjek om en af jer får sundhedsforsikring eller ulykkesdækning gennem arbejde eller pension – så kan private policer måske droppes eller nedjusteres.`, pot: null});
  const rejse = L.find(x => /rejse/i.test(x.l.name));
  if (rejse && hasSyg && !covOk('rejse')) out.push({id: 'overlap-travel', icon: '✈', title: 'Tjek rejseforsikringen mod sygeforsikringen', text: `Sygeforsikringen “danmark” har rejsedækning for medlemmer. Tjek hvad den dækker, og om ${esc(rejse.l.name)} (${kr(sum(rejse.l.amounts))}/år) kan nøjes med fx afbestilling og bagage – eller om kreditkortets rejseforsikring dækker.`, pot: null});
  const oldCar = L.find(x => x.c.type === 'insurance' && /peugeot|107/i.test(x.l.name));
  if (oldCar){ const ip = insPrice(oldCar.l); out.push({id: 'oldcar', icon: '🚗', title: `Forsikring på ${oldCar.l.name.replace(/^bil:\s*/i, '')}`, text: `Den nye pris er ${fmt(ip.last)} kr/md (${kr(ip.now)} om året) – med fuld kasko på en bil fra 2012. På en ældre bil med lav handelsværdi kan det betale sig kun at have lovpligtig ansvar (evt. + delkasko) i stedet for fuld kasko. Sammenlign bilens værdi med kaskopræmie + selvrisiko.`, pot: null, act: 'forsikringer'}); }
  const life = L.filter(x => /livsforsikring/i.test(x.l.name));
  if (life.length) out.push({id: 'life', icon: '🏦', title: 'Livsforsikringer i banken', text: `I betaler ${kr(sum(life.map(x => sum(x.l.amounts))))} om året for ${life.length} livsforsikringer i banken. Tjek hvor meget I allerede er dækket gennem jeres pensionsordninger (ofte er der dødsfaldsdækning), og om summen i banken stadig passer til jeres gæld og børnenes alder.`, pot: null});
  const loan = L.find(x => x.c.type === 'loan' && /(\d+[.,]?\d*)\s*%/.test(x.l.name) && sum(x.l.amounts) > 0);
  if (loan){ const r = loan.l.name.match(/(\d+[.,]?\d*)\s*%/)[1]; out.push({id: 'loanrate', icon: '💳', title: `${loan.l.name.replace(/\s*\(.*\)/, '')} koster ${r} % i rente`, text: `Et ekstra afdrag giver et sikkert “afkast” på ${r} % før rentefradrag. Hvis jeres ferie- eller bufferopsparing giver lavere rente, kan det betale sig at afdrage ekstra (behold en buffer). Spørg også banken om et billigere lån – fx at lægge billånet ind i boliglånet.`, pot: null}); }
  const rest = L.find(x => /restskat/i.test(x.l.name) && sum(x.l.amounts) > 0);
  if (rest) out.push({id: 'restskat', icon: '🧾', title: 'Undgå restskat', text: `I har budgetteret ${kr(sum(rest.l.amounts))} i restskat. Restskat pålægges et procenttillæg – ret forskudsopgørelsen på skat.dk, så skatten passer løbende.`, pot: null});
  const subs = L.filter(x => /kontingent/i.test(x.c.name) && !/syg/i.test(x.l.name) && sum(x.l.amounts) > 0);
  if (subs.length) out.push({id: 'subs', icon: '🔁', title: 'Abonnementstjek før fornyelse', text: `${subs.map(x => esc(x.l.name) + ' ' + kr(sum(x.l.amounts))).join(', ')} – i alt ${kr(sum(subs.map(x => sum(x.l.amounts))))} om året, de fleste fornyes i december. Bruges de alle stadig? Opsig dem I ikke bruger inden fornyelsen.`, pot: null});
  const clever = L.find(x => /clever|opladning|lade/i.test(x.l.name));
  if (clever){ const t = sum(clever.l.amounts); out.push({id: 'charging', icon: '⚡', title: 'Opladning af elbilen', text: `${esc(clever.l.name)} koster ${kr(t)} om året (${kr(t / 12)}/md i snit). ${(() => { try { const cb = comboBest(); return cb ? (cb.gain > chgP().threshold ? `Billigste kombination lige nu er ${esc(cb.best.L.name)} + ${esc(cb.best.E.name)} – ca. ${kr(cb.gain)} billigere om året. ` : `Ingen anden kombination af ladeaftale og elselskab er mere end ${kr(chgP().threshold)} billigere om året, så der er ingen grund til at skifte nu. `) : ''; } catch (e){ return ''; } })()}Se sammenligningen og prøv et skift på <a href="#el">El-fanen</a>.`, pot: null}); }
  if (prev){
    for (const {l, c: cat} of L){
      if (cat.type === 'income') continue;
      let pl = null; prev.categories.forEach(pc => pc.lines.forEach(x => { if (x.id === l.id) pl = x; }));
      if (!pl) continue; const a = sum(pl.amounts), n = sum(l.amounts);
      // kun rigtige prisstigninger: flere betalinger til samme eller lavere pris (fx afdrag hele året) er ikke en stigning at genforhandle
      const med = arr => { const v = arr.map(x => +x || 0).filter(x => x).sort((p, q) => p - q); return v.length ? v[Math.floor(v.length / 2)] : 0; };
      if (med(l.amounts) <= med(pl.amounts) || /clever|opladning|ladeabonnement/i.test(l.name)) continue; // opladning: se El-fanen
      // faste betalinger: sammenlign seneste pris med den nye pris – ikke årssummer, når posten først blev rettet midt i året
      const lastP = (pl.amounts.filter(x => +x).slice(-1)[0]) || 0, newP = (l.amounts.filter(x => +x).slice(-1)[0]) || 0, cnt = l.amounts.filter(x => +x).length, fast = arr => new Set(arr.filter(x => +x)).size <= 3;
      if (fast(l.amounts) && fast(pl.amounts)){ const ex = (newP - lastP) * cnt; if (newP > lastP * 1.05 && ex >= 300 && !riseOk(l) && !out.some(o => o.id === 'rise:' + l.id)) out.push({id: 'yoy:' + l.id, icon: '📊', rise: true, title: `${l.name}: prisen stiger ${pct((newP / lastP - 1) * 100)}`, text: `Fra ${kr(lastP)} til ${kr(newP)} pr. betaling – ca. ${kr(ex)} mere om året. Er stigningen nødvendig, eller kan aftalen genforhandles?`, pot: ex, act: cat.type === 'insurance' ? 'forsikringer' : null}); continue; }
      if (a > 0 && n > a * 1.05 && n - a >= 300 && !riseOk(l) && !out.some(o => o.id === 'rise:' + l.id)) out.push({id: 'yoy:' + l.id, icon: '📊', rise: true, title: `${l.name}: ${pct((n / a - 1) * 100)} i forhold til ${+S.year - 1}`, text: `Fra ${kr(a)} til ${kr(n)} om året. Er stigningen nødvendig, eller kan aftalen genforhandles?`, pot: n - a, act: cat.type === 'insurance' ? 'forsikringer' : null});
    }
  }
  try { tipItems().forEach(t => out.push(t)); } catch (e){}
  // order: with potential first
  return out.sort((a, b) => (b.top ? 1 : 0) - (a.top ? 1 : 0) || (b.pot || 0) - (a.pot || 0));
}
const STATUSES = [['ny', 'Ny'], ['undersoeger', 'Undersøger'], ['gennemfoert', 'Gennemført ✓'], ['droppet', 'Ikke relevant']];
function svTotals(items){
  let pot = 0, real = 0, open = 0, rise = 0;
  for (const it of items){ const st = S.sv.items[it.id] || {status: 'ny'}; if (st.status !== 'droppet' && st.status !== 'gennemfoert') { if (it.rise) rise += it.pot || 0; else pot += it.pot || 0; open++; } if (st.status === 'gennemfoert') real += +st.realized || 0; }
  Object.entries(S.sv.items).forEach(([id, st]) => { if (id.startsWith('manual:') && st.status === 'gennemfoert') real += +st.realized || 0; });
  return {pot, real, open, rise};
}
function updateSvSummary(){ const t = svTotals(analyze(B())); const r = $('[data-sv="real"]'); if (r) r.textContent = kr(t.real); }
/* ---------- LADEAFTALE-TJEK ---------- */
const CHG_DEF = {provider: 'Clever One', altHome: 1.05, altPublic: 2.6, altBox: 120, youFixed: 240, youAdd: 0.15, threshold: 1000, elProvider: 'Clever Power', elMarkup: 0, elAltSub: 18, elAltMarkup: 0, ownPublic: 3.6};
const chgP = () => Object.assign({}, CHG_DEF, (S.chg || {}).params || {});
const ymKey = (y, m) => y + '-' + String(m + 1).padStart(2, '0');
const ymNice = k => { const [y, m] = k.split('-').map(Number); return MONL[m - 1].slice(0, 3) + ' ' + String(y).slice(2); };
function chgRows(){
  const P = chgP(), ms = (S.chg || {}).months || {}, keys = Object.keys(ms).sort(), shares = [];
  keys.forEach(k => { const x = ms[k]; if (+x.total && +x.home && x.total >= x.home) shares.push((x.total - x.home) / x.total); });
  const pubShare = shares.length ? shares.reduce((a, b) => a + b, 0) / shares.length : 0.15;
  return keys.map(k => { const x = ms[k], home = +x.home || 0, pub = +x.total ? Math.max(0, x.total - home) : Math.round(home * pubShare / (1 - pubShare)), est = !+x.total;
    /* Jeres faktiske elpris hjemme = Clevers modregning ÷ kWh fra elregningen; den faste pris bruges kun, når den mangler. */
    const hpReal = home && +x.homeKr > 0, hp = hpReal ? +x.homeKr / home : P.altHome;
    const clever = (+x.sub || 0) + (+x.tillaeg || 0);
    const alt = home * hp + pub * P.altPublic + P.altBox;
    const you = home * hp + pub * (hp + P.youAdd) + P.youFixed;
    return {k, home, pub, est, hpEst: !hpReal, total: home + pub, hp, clever, alt, you, tillaeg: +x.tillaeg || 0, perKwh: home + pub ? clever / (home + pub) : 0}; });
}
function chgSummary(){
  const rows = chgRows().slice(-12); if (!rows.length) return null;
  const n = rows.length, k = 12 / n;
  /* Findes der udbydere i listen, er alternativet den billigste af dem – ellers de faste forudsætninger. */
  let altName = 'Betal pr. kWh hos andet selskab';
  const lst = provList('lade'); if (lst.length){ const smx = {rows, n}; const bp = lst.map(p => ({p, y: provYear(p, smx)})).sort((a, b) => a.y - b.y)[0].p;
    rows.forEach(r => { r.alt = ladeMonth(bp, r); }); altName = bp.name || 'Bedste udbyder i listen'; }
  const s = f => rows.reduce((a, r) => a + r[f], 0);
  const clever = s('clever') * k, alt = s('alt') * k, you = s('you') * k, kwh = s('total') * k, pub = s('pub') * k;
  const best = Math.min(alt, you), diff = clever - best;
  const last3 = rows.slice(-3), till3 = last3.reduce((a, r) => a + r.tillaeg, 0) / Math.max(1, last3.length);
  const lastSub = +(((S.chg || {}).months || {})[rows[n - 1].k] || {}).sub || 849, fc = lastSub + Math.round(rows.reduce((a, r) => a + r.tillaeg, 0) / n);
  return {rows, n, clever, alt, you, best, diff, kwh, pub, till3, fc, altName, bestName: alt <= you ? altName : 'Clever You'};
}
function chgStreak(){
  const sm = chgSummary(); if (!sm) return 0; const useAlt = sm.alt <= sm.you; let n = 0;
  for (let i = sm.rows.length - 1; i >= 0; i--){ const r = sm.rows[i]; if (r.clever > (useAlt ? r.alt : r.you)) n++; else break; }
  return n;
}
function chgTrend(sm){
  /* Advarer når alternativet har været billigst de seneste 3 måneder i træk, selv om 12-måneders summen stadig ser fin ud. */
  const P = chgP(), last = sm.rows.slice(-3); if (last.length < 3 || sm.diff > P.threshold) return null;
  const useAlt = sm.alt <= sm.you, d = last.map(r => r.clever - (useAlt ? r.alt : r.you));
  if (d.some(x => x <= 0)) return null;
  const perMd = d.reduce((a, b) => a + b, 0) / d.length;
  return {n: Math.max(last.length, chgStreak()), perMd, perYr: perMd * 12, name: useAlt ? sm.altName : 'Clever You'};
}
function chgMissing(){ const now = new Date(); if (now.getDate() < 25) now.setMonth(now.getMonth() - 1); const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1), k = ymKey(prev.getFullYear(), prev.getMonth()); const ms = (S.chg || {}).months || {}; return Object.keys(ms).length && !ms[k] ? k : null; }
function chgCard(){
  const sm = chgSummary(), P = chgP(), b = B(), cl = allLines(b, (l, c) => /clever|opladning|ladeabonnement/i.test(l.name) && c.type !== 'income')[0];
  if (!sm) return `<div class="card"><h2>Ladeaftale-tjek</h2><p style="margin:0 0 10px">Notér hver måned jeres opladning fra Clevers opgørelse og elregningen. Så holder appen øje med, om ladeaftalen stadig kan betale sig.</p><button class="btn small primary" data-act="chgAdd">+ Tilføj måned</button></div>`;
  const fc = chgFc(), D = fc ? {clever: fc.clever, best: fc.best, bestName: fc.bestName, diff: fc.diff, kwh: fc.kwh, pub: fc.pub, sub: 'forventet ' + fcLabel(fc.nm)} : {clever: sm.clever, best: sm.best, bestName: sm.bestName, diff: sm.diff, kwh: sm.kwh, pub: sm.pub, sub: 'seneste 12 mdr.'};
  const fcMd = fc ? Math.round(fc.clever / 12) : sm.fc;
  const ok = D.diff <= P.threshold, max = Math.max(...sm.rows.map(r => Math.max(r.clever, r.alt, r.you)), 1);
  const bars = `<div style="display:flex;gap:6px;align-items:flex-end;height:120px;margin:10px 0 4px">${sm.rows.map(r => `<div style="flex:1;display:flex;gap:2px;align-items:flex-end;height:100%" data-tip="<b>${ymNice(r.k)}</b><br>${esc(P.provider)}: ${kr(r.clever)}<br>${esc(sm.altName)}: ${kr(r.alt)}<br>Clever You: ${kr(r.you)}<br>${fmt(r.total)} kWh${r.est ? ' (ude skønnet)' : ''} · heraf ude ${fmt(r.pub)}"><i style="flex:1;background:var(--s1);border-radius:3px 3px 0 0;height:${(r.clever / max * 100).toFixed(1)}%"></i><i style="flex:1;background:var(--s2);border-radius:3px 3px 0 0;height:${(r.alt / max * 100).toFixed(1)}%"></i></div>`).join('')}</div>
    <div style="display:flex;gap:6px;font-size:11px;color:var(--ink-3)">${sm.rows.map(r => `<span style="flex:1;text-align:center">${ymNice(r.k).split(' ')[0]}</span>`).join('')}</div>
    <div class="legend" style="margin-top:6px"><span><i style="background:var(--s1)"></i>${esc(P.provider)}</span><span><i style="background:var(--s2)"></i>${esc(sm.altName)}</span></div>`;
  const miss = chgMissing(), trend = chgTrend(sm), src = (S.chg || {}).source;
  return `<div class="card"><h2 style="display:flex;gap:8px;align-items:center"><span style="flex:1">Ladeaftale-tjek ${chgMissing() ? `<span class="badge warn stb">⚠ ${esc(ymNice(chgMissing()))} mangler</span>` : stBadge(0, '', 'Opdateret')}<span class="hint">${esc(P.provider)} · ${fc ? 'helårsestimat' : 'seneste ' + sm.n + ' måneder'}</span></span><button class="btn small" data-act="chgAdd">+ Tilføj måned</button></h2>
    ${src ? `<p class="muted hide-m" style="font-size:12.5px;margin:-4px 0 8px">🔄 ${esc(src)}</p>` : ''}
    <div class="tiles t4">${tile(esc(P.provider), kr(D.clever), 'pr. år · ' + D.sub)}${tile('Bedste alternativ', kr(D.best), esc(D.bestName))}${tile(ok ? 'Status' : 'Kan spares', ok ? '<span class="st-good">✓ Fortsæt</span>' : `<span class="st-crit">${kr(D.diff)}</span>`, ok ? (D.diff > 0 ? `alternativ ${kr(D.diff)} billigere – under grænsen` : `${kr(-D.diff)} billigere end alternativ`) : 'pr. år – overvej at skifte')}${tile('Forbrug', fmt(D.kwh) + ' kWh', 'pr. år · ' + Math.round(D.pub / Math.max(1, D.kwh) * 100) + ' % ude')}</div>
    ${fc ? mFold('fcnote', 'Sådan er det regnet', fcNote(fc) + (src ? `<p class="muted only-m" style="font-size:12.5px;margin:6px 0 0">🔄 ${esc(src)}</p>` : '')) : ''}
    ${miss ? `<div class="banner warn">Mangler tal for ${ymNice(miss)}. <button class="btn small" data-act="chgAdd" data-k="${miss}">Tilføj</button></div>` : ''}
    ${trend ? `<div class="banner warn">⚠ De seneste ${trend.n} måneder har ${esc(trend.name)} været billigst – i snit ${kr(trend.perMd)}/md. ${fc ? (D.diff > 0 ? `Over et helt år er forskellen ca. <b>${kr(D.diff)}</b>, som er under jeres grænse på ${kr(P.threshold)}.` : `Over et helt år er ${esc(P.provider)} stadig billigst.`) : 'Over 12 måneder ser det stadig fint ud.'} Hold øje med det.</div>` : ''}
    ${!trend && sm.till3 > 250 ? `<div class="banner warn">Energitillægget er i snit ${kr(sm.till3)}/md de seneste 3 måneder. Holder det sig, så tjek igen om et par måneder.</div>` : ''}
    ${bars}
    <div style="margin:10px 0 0"><button class="btn small" data-act="simGo">🔀 Prøv et skift – se effekten</button></div>
    <p class="muted" style="font-size:13px;margin:8px 0 0">Forventet ${esc(P.provider)} næste år: ca. <b>${kr(fcMd)}/md</b> (abonnement + ${fc && fc.pf.M ? 'statistisk estimeret' : 'gns.'} energitillæg).${cl ? (knownChange(cl.l, +S.year + 1) ? ` Noteret i ↗ Priser ${+S.year + 1}: <b>${esc(knownLabel(cl.l.next).replace('Kendt ændring: ', ''))}</b>. <button class="btn small ghost" data-act="chgKnown" data-c="${cl.c.id}" data-l="${cl.l.id}" data-v="${Math.round(fcMd / 10) * 10}">Ret til ${fmt(Math.round(fcMd / 10) * 10)} kr</button>` : ` <button class="btn small" data-act="chgKnown" data-c="${cl.c.id}" data-l="${cl.l.id}" data-v="${Math.round(fcMd / 10) * 10}">Brug i ↗ Priser ${+S.year + 1}</button>`) : ''}</p>
    ${mFold('elreg', 'Elregningen måned for måned', elSection())}
    <details class="fold" style="margin-top:8px"><summary>Måneder og forudsætninger</summary>
      <div class="tscroll" style="margin-top:6px"><table class="t" style="font-size:13px"><thead><tr><th>Måned</th><th>kWh i alt</th><th>Hjemme</th><th>Ude</th><th>Hjemme kr/kWh</th><th>Tillæg</th><th>${esc(P.provider)}</th><th>Bedste alternativ</th><th>Clever You</th><th></th></tr></thead><tbody>
      ${sm.rows.slice().reverse().map(r => `<tr><td>${ymNice(r.k)}</td><td class="num">${fmt(r.total)}${r.est ? '*' : ''}</td><td class="num">${fmt(r.home)}</td><td class="num">${fmt(r.pub)}</td><td class="num">${r.hp.toFixed(2).replace('.', ',')}${r.hpEst ? '†' : ''}</td><td class="num">${fmt(r.tillaeg)}</td><td class="num">${fmt(r.clever)}</td><td class="num">${fmt(r.alt)}</td><td class="num">${fmt(r.you)}</td><td><button class="btn ghost small" data-act="chgAdd" data-k="${r.k}">Ret</button></td></tr>`).join('')}</tbody></table></div>
      <p class="muted" style="font-size:12.5px">* Opladning ude er skønnet ud fra de andre måneder. ${esc(P.provider)}: abonnement + energitillæg – strømmen hjemme modregnes. Bedste alternativ: ${esc(sm.altName)} med prisen fra listen, hjemme til jeres faktiske elpris (Clevers modregning ÷ kWh)${sm.rows.some(r => r.hpEst) ? ` – † mangler, regnet med ${String(P.altHome).replace('.', ',')} kr/kWh` : ''}, og engangsudgifter fordelt over ${PROV_SETUP_YEARS} år. Clever You: ${P.youFixed} kr/md + jeres egen strømpris (+${String(P.youAdd).replace('.', ',')} kr ude).</p>
      <button class="btn small" data-act="chgParams">Ret forudsætninger</button></details></div>`;
}
function elRows(){ const ms = (S.chg || {}).months || {}; return Object.keys(ms).sort().filter(k => +ms[k].elKwh).map(k => { const x = ms[k]; return {k, kwh: +x.elKwh, house: Math.max(0, +x.elKwh - (+x.home || 0)), price: +x.elPrice || 0, bill: +x.elBill || 0, sub: +x.elSub || 0}; }); }
function elSection(){
  const rows = elRows().slice(-12); if (!rows.length) return '';
  const P = chgP(), n = rows.length, k = 12 / n, s = f => rows.reduce((a, r) => a + r[f], 0);
  const bill = s('bill') * k, kwh = s('kwh') * k, house = s('house') * k, sub = rows[n - 1].sub || 59;
  const save = (sub - P.elAltSub) * 12 + kwh * ((P.elMarkup - P.elAltMarkup) / 100);
  const last = rows[n - 1], prev = rows.slice(-4, -1), avgP = prev.length ? prev.reduce((a, r) => a + r.price, 0) / prev.length : last.price;
  const max = Math.max(...rows.map(r => r.bill), 1);
  return `<div class="box" style="margin-top:12px"><h4>Elregningen (${esc(P.elProvider)}) <span class="hint">seneste ${n} måneder</span></h4>
    <div class="tiles t3">${tile('Elregning efter modregning', kr(bill), 'pr. år · ' + kr(bill / 12) + '/md')}${tile('Husstanden bruger', fmt(house) + ' kWh', 'pr. år (uden bilen)')}${tile('Elpris ' + ymNice(last.k), (last.price / 100).toFixed(2).replace('.', ',') + ' kr/kWh', 'spotpris inkl. moms' + (avgP ? ` · ${last.price >= avgP ? '+' : ''}${Math.round((last.price / avgP - 1) * 100)} % mod de 3 mdr. før` : ''))}</div>
    <div style="display:flex;gap:6px;align-items:flex-end;height:70px;margin:10px 0 4px">${rows.map(r => `<i style="flex:1;background:var(--s1);border-radius:3px 3px 0 0;height:${(r.bill / max * 100).toFixed(1)}%" data-tip="<b>${ymNice(r.k)}</b><br>Regning ${kr(r.bill)}<br>${fmt(r.kwh)} kWh i alt, husstand ${fmt(r.house)}<br>Elpris ${(r.price / 100).toFixed(2).replace('.', ',')} kr/kWh"></i>`).join('')}</div>
    <p style="margin:6px 0 0;font-size:13.5px">${provList('el').length ? `Andre elselskaber står under <a href="#el/provBox-el">Sammenlign</a>.` : save > 150 ? `Et elselskab med ${P.elAltMarkup} øre i tillæg og ${P.elAltSub} kr/md kunne spare ca. <b>${kr(save)}</b> om året – men så modregnes ladeboksen ikke længere automatisk på elregningen.` : `<span class="st-good">✓ ${esc(P.elProvider)} er blandt de billigste</span> (spotpris + ${String(P.elMarkup).replace('.', ',')} øre, ${fmt(sub)} kr/md) og modregner ladeboksen automatisk.`}</p></div>`;
}
function chgModal(k){
  const now = new Date(); if (!k){ const keys = Object.keys((S.chg || {}).months || {}).sort(), d = new Date(now.getFullYear(), now.getMonth() - 1, 1), lim = ymKey(d.getFullYear(), d.getMonth());
    let nx = lim; if (keys.length){ const [ly, lm] = keys[keys.length - 1].split('-').map(Number); const n2 = ymKey(lm === 12 ? ly + 1 : ly, lm === 12 ? 0 : lm); nx = n2 <= lim ? n2 : lim; } k = chgMissing() || nx; }
  const x = ((S.chg || {}).months || {})[k] || {}, last = Object.values((S.chg || {}).months || {}).slice(-1)[0] || {};
  const ys = [now.getFullYear() - 1, now.getFullYear()];
  openModal(`<h2>Opladning – måned</h2><p class="muted" style="margin:0 0 10px">Tallene står i Clevers månedlige opgørelse og i elregningen fra Clever Power.</p>
    <label class="field">Indsæt koden fra Claudes besked (valgfrit)<input class="inp" id="cgPaste" placeholder="CLEVER 2026-11 sub=849 til=… tot=… home=… kr=… el=… pris=… regning=…" autocomplete="off"></label>
    <div class="row2"><label class="field">Måned<select class="inp" id="cgM">${MONL.map((m, i) => `<option value="${i}" ${+k.split('-')[1] - 1 === i ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
    <label class="field">År<select class="inp" id="cgY">${ys.map(y => `<option ${+k.split('-')[0] === y ? 'selected' : ''}>${y}</option>`).join('')}</select></label></div>
    <div class="row2" style="margin-top:10px"><label class="field">Abonnement (kr)<input class="inp num" id="cgSub" inputmode="decimal" value="${kr0(x.sub ?? last.sub ?? 849)}"></label>
    <label class="field">Energitillæg for måneden (kr)<input class="inp num" id="cgTil" inputmode="decimal" value="${kr0(x.tillaeg)}" placeholder="0"></label></div>
    <label class="field" style="margin-top:10px">kWh i alt (står ved energitillægget – tom hvis intet tillæg)<input class="inp num" id="cgTot" inputmode="decimal" value="${kr0(x.total)}"></label>
    <div class="row2" style="margin-top:10px"><label class="field">Hjemme kWh (elregning: modregning af ladeboks)<input class="inp num" id="cgHome" inputmode="decimal" value="${kr0(x.home)}"></label>
    <label class="field">Modregnet beløb (kr)<input class="inp num" id="cgHomeKr" inputmode="decimal" value="${kr0(x.homeKr)}"></label></div>
    <h4 style="margin:14px 0 6px;font-size:14px">Elregningen (valgfrit)</h4>
    <div class="row3"><label class="field">kWh i alt (måleren)<input class="inp num" id="cgElK" inputmode="decimal" value="${kr0(x.elKwh)}"></label>
    <label class="field">Elpris (øre/kWh)<input class="inp num" id="cgElP" inputmode="decimal" value="${x.elPrice != null ? String(x.elPrice).replace('.', ',') : ''}"></label>
    <label class="field">At betale (kr)<input class="inp num" id="cgElB" inputmode="decimal" value="${kr0(x.elBill)}"></label></div>
    <label class="field" style="margin-top:10px;max-width:200px">Abonnement (kr/md)<input class="inp num" id="cgElS" inputmode="decimal" value="${kr0(x.elSub ?? last.elSub ?? 59)}"></label>
    <p class="muted" style="font-size:12.5px;margin:8px 0 0">Energitillægget for fx oktober står på opgørelsen, der kommer i november.</p>
    <div class="acts">${x.home != null ? '<button class="btn danger" data-act="cgDel">Slet</button>' : ''}<span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="cgSave">Gem</button></div>`, () => {
    const key = () => ymKey(+$('#cgY').value, +$('#cgM').value);
    $('#cgPaste').addEventListener('input', e => { const t = e.target.value, g = re => { const m = t.match(re); return m ? m[1] : null; };
      const ym = g(/(\d{4}-\d{2})/); if (ym){ const [yy, mm] = ym.split('-').map(Number); if (![...$('#cgY').options].some(o => +o.value === yy)) $('#cgY').add(new Option(yy, yy)); $('#cgY').value = String(yy); $('#cgM').value = String(mm - 1); }
      [['sub', '#cgSub'], ['til', '#cgTil'], ['tot', '#cgTot'], ['home', '#cgHome'], ['kr', '#cgHomeKr'], ['el', '#cgElK'], ['pris', '#cgElP'], ['regning', '#cgElB'], ['elabo', '#cgElS']].forEach(([n, id]) => { const v = g(new RegExp(n + '=([-\\d.,]*)')); if (v != null) $(id).value = v === '-' ? '' : v; });
      if (ym) toast('Tallene er udfyldt – tjek og gem'); });
    MODAL_ACTS = {
      cgSave(){ const v = id => { const t = $(id).value.trim(); return t === '' ? null : parseNum(t); };
        const d = {sub: v('#cgSub'), tillaeg: v('#cgTil') || 0, total: v('#cgTot'), home: v('#cgHome'), homeKr: v('#cgHomeKr')};
        const ek = v('#cgElK'); if (ek){ Object.assign(d, {elKwh: ek, elPrice: v('#cgElP'), elBill: v('#cgElB'), elSub: v('#cgElS')}); }
        if (d.home == null){ toast('Skriv mindst kWh hjemme'); return; }
        S.chg = Object.assign({months: {}}, S.chg); S.chg.months = Object.assign({}, S.chg.months); if (key() !== k) delete S.chg.months[k]; S.chg.months[key()] = d; saveChg(); closeModal(); render(); toast('Gemt'); },
      cgDel(){ delete S.chg.months[k]; saveChg(); closeModal(); render(); }
    };
  });
}
function chgParamsModal(){
  const P = chgP(), f = (id, l, v, h) => `<label class="field">${l}<input class="inp num" id="${id}" inputmode="decimal" value="${String(v).replace('.', ',')}">${h ? `<small class="muted">${h}</small>` : ''}</label>`;
  openModal(`<h2>Forudsætninger</h2><p class="muted" style="margin:0 0 10px">Ret dem, når priserne ændrer sig, eller når I har fået et konkret tilbud.</p>
    <label class="field">Nuværende aftale<input class="inp" id="cpProv" value="${esc(P.provider)}"></label>
    <div class="row2" style="margin-top:10px">${f('cpH', 'Elpris hjemme, når elregningen mangler (kr/kWh)', P.altHome, 'ellers bruges jeres faktiske pris fra elregningen')}${f('cpP', 'Andet selskab – ude (kr/kWh)', P.altPublic)}</div>
    <div class="row2" style="margin-top:10px">${f('cpB', 'Ladeboks leje/service (kr/md)', P.altBox)}${f('cpYF', 'Clever You (kr/md)', P.youFixed)}</div>
    <div class="row2" style="margin-top:10px">${f('cpYA', 'Clever You – tillæg ude (kr/kWh)', P.youAdd)}${f('cpT', 'Skift-grænse (kr/år)', P.threshold, 'advarsel når alternativet er så meget billigere')}</div>
    <div class="row2" style="margin-top:10px">${f('cpOP', 'Egen ladeboks – ude uden abonnement (kr/kWh)', P.ownPublic, 'bruges i “Egen ladeboks uden abonnement”')}</div>
    <h4 style="margin:14px 0 6px;font-size:14px">Elaftale</h4>
    <label class="field">Nuværende elselskab<input class="inp" id="cpElP" value="${esc(P.elProvider)}"></label>
    <div class="row3" style="margin-top:10px">${f('cpElM', 'Nuværende tillæg (øre/kWh)', P.elMarkup)}${f('cpElAS', 'Alternativ abonnement (kr/md)', P.elAltSub)}${f('cpElAM', 'Alternativ tillæg (øre/kWh)', P.elAltMarkup)}</div>
    <div class="acts"><button class="btn ghost" data-act="cpReset">Standard</button><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="cpSave">Gem</button></div>`, () => {
    MODAL_ACTS = {
      cpSave(){ const n = id => parseNum($(id).value); S.chg = Object.assign({months: {}}, S.chg, {params: {provider: $('#cpProv').value.trim() || 'Clever One', altHome: n('#cpH'), altPublic: n('#cpP'), altBox: n('#cpB'), youFixed: n('#cpYF'), youAdd: n('#cpYA'), threshold: n('#cpT'), elProvider: $('#cpElP').value.trim() || 'Clever Power', elMarkup: n('#cpElM'), elAltSub: n('#cpElAS'), elAltMarkup: n('#cpElAM'), ownPublic: n('#cpOP')}}); saveChg(); closeModal(); render(); },
      cpReset(){ S.chg = Object.assign({months: {}}, S.chg); delete S.chg.params; saveChg(); closeModal(); render(); }
    };
  });
}

/* ---------- ANDRE UDBYDERE OG TILBUD (opladning og el) ----------
   settings/charging.providers[id] = {cat: 'lade' | 'el', name, kind: 'marked' (fundet af Claude på nettet) | 'tilbud' (jeres eget), fee kr/md, setup engangsbeløb, binding mdr, note, src, date}
   Opladning: homeKr fast kr/kWh hjemme (tom = jeres egen elpris), homeAdd kr/kWh oven i elprisen, publicKr kr/kWh ude, incl kWh/md inkluderet, excessKr kr/kWh over incl (tom = jeres elpris).
   El: markup øre/kWh oven i spotprisen, fixedKr fast elpris kr/kWh (kun strømmen – tom = spotpris).
   Prisen regnes på jeres eget forbrug de seneste op til 12 måneder. Upload af tilbud sker kun, når I selv vælger det. */
const PROV_SETUP_YEARS = 5;
const TAX_LOW_FROM = '2026-01'; // elafgiften blev sat ned til 0,8 øre pr. 1.1.2026 – ældre hjemmepriser kan ikke bruges til at forudsige nye
const provCat = p => p.cat === 'el' ? 'el' : 'lade';
const provLid = (id, cat) => (cat === 'el' ? 'eltilbud-' : 'ladetilbud-') + id;
const provList = cat => Object.entries((S.chg || {}).providers || {}).filter(([, p]) => p && !p.hidden && provCat(p) === cat).map(([id, p]) => Object.assign({id}, p));
const nDocsOf = lid => ((S.docs.lines || {})[lid] || []).length;
// Én måned hos en ladeaftale (r fra chgRows). Clever One (cur): abonnement + tillæg – strømmen hjemme modregnes.
// Fast-pris-pakker (incl): opladning ude bruger af pakken først, resten hjemme. till = energitillæg på pakkens kWh efter samme regel som Clevers.
function ladeParts(L, r){
  if (L.cur) return {fee: r.clever, home: 0, pub: 0};
  const hk = +L.homeKr > 0 ? +L.homeKr : r.hp + (+L.homeAdd || 0), pk = +L.publicKr > 0 ? +L.publicKr : chgP().ownPublic;
  if (!(+L.incl > 0)) return {fee: +L.fee || 0, home: r.home * hk, pub: r.pub * (+L.publicKr || 0)};
  const pi = Math.min(r.pub, +L.incl), hi = Math.min(r.home, +L.incl - pi), rate = L.till && r.total ? r.tillaeg / r.total : 0;
  return {fee: (+L.fee || 0) + rate * (pi + hi), home: (r.home - hi) * (+L.excessKr > 0 ? +L.excessKr : hk), pub: (r.pub - pi) * pk};
}
function ladeMonth(L, r){ const x = ladeParts(L, r); return x.fee + x.home + x.pub + (L.cur ? 0 : ((+L.setup || 0) + leave(simState())) / (PROV_SETUP_YEARS * 12)); }
function provYear(p, sm){ return sm.rows.reduce((a, r) => a + ladeMonth(p, r), 0) * 12 / sm.n; }
const elEff = (E, e) => +E.fixedKr > 0 ? +E.fixedKr : (e.price - (+chgP().elMarkup || 0) + (+E.markup || 0)) / 100; // kr/kWh for strømmen
const elMonth = (E, e) => E.cur ? e.house * e.price / 100 + e.sub : (+E.fee || 0) + e.house * elEff(E, e);
function elCur(rows){ const k = 12 / rows.length; return rows.reduce((a, r) => a + elMonth({cur: true}, r), 0) * k; }
function elYear(p, rows){
  const P = chgP(), k = 12 / rows.length, fee = +p.fee || 0;
  const s2 = rows.reduce((a, r) => a + elMonth(p, r), 0);
  return s2 * k + (+p.setup || 0) / PROV_SETUP_YEARS;
}
function chgMarketReq(){ const r = (S.req || {}).chgMarket, last = (S.chg || {}).marketRun; return r && (!last || r > last) ? r : null; }
function provBlock(cat, cur, curName, curSub, yr, intro){
  const P = chgP(), list = provList(cat).map(p => Object.assign(p, {yr: yr(p)})).sort((a, b) => a.yr - b.yr);
  const best = list[0], gain = best ? cur - best.yr : 0, mr = (S.chg || {}).marketRun, lim = cat === 'el' ? 300 : P.threshold;
  const dd = ds => ds ? dkDate(String(ds).slice(0, 10)) : '';
  const meta = p => cat === 'el' ? [+p.fixedKr > 0 ? 'fast pris ' + String(p.fixedKr).replace('.', ',') + ' kr/kWh' : 'spot + ' + String(+p.markup || 0).replace('.', ',') + ' øre', fmt(+p.fee || 0) + ' kr/md']
    : [+p.incl > 0 ? fmt(p.incl) + ' kWh inkl.' + (p.till ? ' + energitillæg' : '') : '', +p.publicKr ? 'ude ' + String(p.publicKr).replace('.', ',') + ' kr/kWh' : ''];
  const row = p => { const d = p.yr - cur, nd = nDocsOf(provLid(p.id, cat));
    const m = [p.kind === 'tilbud' ? '📝 Jeres tilbud' : '🌐 Markedspris', dd(p.date), nd ? '📎 ' + nd : '', ...meta(p), +p.binding ? 'binding ' + fmt(p.binding) + ' mdr' : ''].filter(Boolean).map(esc).join(' · ');
    return `<div class="prow"><div class="pn"><b>${esc(p.name || 'Uden navn')}</b><br><span class="muted" style="font-size:12px">${m}</span>${p.note ? `<br><span class="muted" style="font-size:12px">${esc(p.note)}</span>` : ''}</div>
      <div class="pv"><b>${kr(p.yr)}</b><span style="font-size:12px">${d < 0 ? `<span class="st-good">${kr(-d)} billigere</span>` : `<span class="muted">${kr(d)} dyrere</span>`}</span><button class="btn ghost small" data-act="provEdit" data-id="${esc(p.id)}" data-cat="${cat}">Ret</button></div></div>`; };
  return `<details class="fold provbox" id="provBox-${cat}" style="margin-top:8px"><summary>${cat === 'el' ? 'Andre elselskaber og tilbud' : 'Andre ladeaftaler og tilbud'} (${list.length})${best && gain > lim ? ` <span class="badge warn">${esc(best.name)} ca. ${kr(gain)}/år billigere</span>` : ''}</summary>
    <p class="muted" style="font-size:13px;margin:6px 0">${intro}</p>
    ${list.length ? `<div class="plist"><div class="prow cur"><div class="pn"><b>${esc(curName)}</b><br><span class="muted" style="font-size:12px">${esc(curSub)}</span></div><div class="pv"><b>${kr(cur)}</b><span class="muted" style="font-size:12px">pr. år</span></div></div>
      ${list.map(row).join('')}</div>` : '<p class="muted" style="font-size:13px">Ingen endnu. Bed Claude finde markedspriser, eller tilføj et tilbud, I har fået.</p>'}
    <p class="muted" style="font-size:12px;margin:6px 0">${cat === 'el' ? 'Kun strømmen til husstanden og abonnementet sammenlignes – nettarif, elafgift og moms er de samme hos alle elselskaber. NB: Clever Power modregner ladeboksen automatisk; tjek at det også virker hos et nyt elselskab. ' : ''}Etablering (og nedtagning af den nuværende ladeboks) er fordelt over ${PROV_SETUP_YEARS} år. ${mr ? `Markedspriser fundet af Claude på nettet ${esc(dd(mr))} – de er vejledende.` : ''} Hent altid et rigtigt tilbud, før I skifter.</p>
    <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn small" data-act="provEdit" data-cat="${cat}">+ Tilføj tilbud</button>${chgMarketReq() ? `<span class="badge">⏳ Bestilt – Claude finder markedspriser ${esc(readWhen())}</span>` : '<button class="btn small ghost" data-act="provMarket">🔄 Bed Claude opdatere markedspriser</button>'}</div></details>`;
}
/* ---------- HELÅRSESTIMAT ----------
   Sammenligningerne regnes over hele år. Forbrug og elpris pr. måned = gennemsnit af samme kalendermåned i de år, appen har tal for.
   Clevers energitillæg estimeres statistisk: tillæg pr. kWh ≈ a · (elpris − b), fundet ud fra de måneder, hvor tillægget har fandtes.
   Alt regnes med nutidens priser og vilkår (abonnementer i dag), så årene kan sammenlignes. */
function tillModel(){
  const ms = (S.chg || {}).months || {}, keys = Object.keys(ms).sort(), st = keys.find(k => +ms[k].tillaeg > 0); if (!st) return null;
  const pts = keys.filter(k => k >= st && +ms[k].elPrice > 0 && (+ms[k].total > 0 || !+ms[k].tillaeg)).map(k => ({p: ms[k].elPrice / 100, r: +ms[k].total > 0 ? (+ms[k].tillaeg || 0) / ms[k].total : 0}));
  if (pts.length < 4) return null;
  let best = null;
  for (let i = 40; i <= 160; i++){ const b = i / 100, xs = pts.map(q => Math.max(0, q.p - b)), sxx = xs.reduce((a, x) => a + x * x, 0); if (!sxx) continue;
    const a = xs.reduce((s2, x, j) => s2 + x * pts[j].r, 0) / sxx, e = xs.reduce((s2, x, j) => s2 + (pts[j].r - a * x) ** 2, 0); if (!best || e < best.e) best = {a, b, e}; }
  return best && best.a > 0 ? {a: best.a, b: best.b, n: pts.length, from: st} : null;
}
const tillRate = (M, pKr) => M ? Math.max(0, M.a * (pKr - M.b)) : 0;
/* ---------- LADEMØNSTER ----------
   Følger jeres vaner ud fra de måneder, der hentes fra Clevers opgørelser: hvor meget I lader, og hvor stor en del der er ude.
   Prognosen rykkes halvvejs mod de seneste 3 måneder, så en enkelt usædvanlig måned ikke vælter den. */
function chgHabit(){
  const rows = chgRows(); if (rows.length < 6) return null; const by = {}; rows.forEach(r => { by[r.k] = r; });
  const prevK = k => (+k.slice(0, 4) - 1) + k.slice(4), sum = (a, f) => a.reduce((t, r) => t + f(r), 0), sh = a => { const t = sum(a, r => r.total); return t ? sum(a, r => r.pub) / t : 0; };
  const L3 = rows.slice(-3), P3 = L3.map(r => by[prevK(r.k)]).filter(Boolean), real = rows.slice(-12).filter(r => !r.est), R3 = real.slice(-3);
  const raw = P3.length === 3 && sum(P3, r => r.total) ? sum(L3, r => r.total) / sum(P3, r => r.total) : null, f = raw == null ? 1 : Math.min(1.25, Math.max(.75, 1 + (raw - 1) / 2));
  const s12 = real.length >= 3 ? sh(real) : null, s3 = real.length >= 6 ? sh(R3) : s12, now = s12 == null ? null : (s12 + s3) / 2;
  return {rows: rows.slice(-12), last: L3.map(r => r.k), raw, rawEst: P3.some(r => r.est), f, s12, s3, now, k3: R3.length ? [R3[0].k, R3[R3.length - 1].k] : null};
}
function habitCard(){
  const h = chgHabit(); if (!h || h.s12 == null) return ''; const P = chgP(), pc = v => Math.round(v * 100) + ' %', max = Math.max(...h.rows.map(r => r.total), 1), d = Math.round((h.s3 - h.s12) * 100), lv = h.raw == null ? null : Math.round((h.raw - 1) * 100);
  const span = k => `${ymNice(k[0])}–${ymNice(k[1])}`, moved = Math.abs(d) >= 10 || (lv != null && Math.abs(lv) >= 20);
  const bar = r => `<div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:2px;height:100%" data-tip="<b>${ymNice(r.k)}</b><br>Hjemme: ${fmt(r.home)} kWh<br>Ude: ${fmt(r.pub)} kWh${r.est ? ' (skønnet)' : ` (${pc(r.total ? r.pub / r.total : 0)})`}"><i style="background:var(--s2);border-radius:3px 3px 0 0;height:${(r.pub / max * 100).toFixed(1)}%${r.est ? ';opacity:.45' : ''}"></i><i style="background:var(--s1);height:${(r.home / max * 100).toFixed(1)}%"></i></div>`;
  return `<div class="card" id="habitCard"><h2>Jeres lademønster <span class="hint">hjemme og ude · følger opgørelserne</span></h2>
    <div class="tiles t3">${tile('Opladet ude', pc(h.s3), h.k3 ? 'seneste 3 målte mdr. · ' + span(h.k3) : 'seneste måneder')}${tile('Ude over et år', pc(h.s12), 'seneste 12 mdr.')}${tile('Opladning i alt', lv == null ? '–' : (lv > 0 ? '+' : '') + lv + ' %', lv == null ? 'mangler tal fra sidste år' : 'seneste 3 mdr. mod samme tid sidste år' + (h.rawEst ? ' (delvist skønnet)' : ''))}</div>
    <div style="display:flex;gap:6px;align-items:flex-end;height:110px;margin:10px 0 4px">${h.rows.map(bar).join('')}</div>
    <div style="display:flex;gap:6px;font-size:11px;color:var(--ink-3)">${h.rows.map(r => `<span style="flex:1;text-align:center">${ymNice(r.k).split(' ')[0]}</span>`).join('')}</div>
    <div class="legend" style="margin-top:6px"><span><i style="background:var(--s1)"></i>Hjemme</span><span><i style="background:var(--s2)"></i>Ude${h.rows.some(r => r.est) ? ' (svag = skønnet)' : ''}</span></div>
    ${moved ? `<div class="banner warn">Jeres vaner har flyttet sig: ${[Math.abs(d) >= 10 ? `andelen ude er ${d > 0 ? 'steget' : 'faldet'} ${Math.abs(d)} procentpoint` : '', lv != null && Math.abs(lv) >= 20 ? `I lader ${Math.abs(lv)} % ${lv > 0 ? 'mere' : 'mindre'} end sidste år` : ''].filter(Boolean).join(', og ')}. Sammenligningerne nedenfor er rettet til.</div>` : ''}
    <p class="muted" style="font-size:13px;margin:8px 0 0">Sammenligningerne regner nu med <b>${pc(h.now)} ude</b>${h.f !== 1 ? ` og ${Math.abs(Math.round((h.f - 1) * 100))} % ${h.f < 1 ? 'mindre' : 'mere'} opladning end sidste år` : ''} – halvvejs mellem året og de seneste 3 måneder. Det retter sig selv, hver gang en ny opgørelse hentes. Hos ${esc(P.provider)} betyder ude eller hjemme ikke noget for prisen, men hos de andre er det afgørende.</p></div>`;
}
/* Forventet elpris for det kommende år (settings/charging.outlook, hentes hver måned af en planlagt opgave): raw = forventet spotpris i Vestdanmark, øre/kWh uden moms.
   follow = jeres egen pris i forhold til gennemsnittet (under 1, fordi en stor del bruges om natten). */
function elOutlook(){ const o = (S.chg || {}).outlook; if (!o || !(+o.raw > 0) || !o.date || (Date.now() - new Date(o.date)) / 864e5 > 120) return null; return {raw: +o.raw, ore: +o.raw * 1.25 * (+o.follow > 0 ? +o.follow : .9), date: o.date, src: o.src || ''}; }
function chgProfile(habit = true){
  const ms = (S.chg || {}).months || {}, lr = {}; chgRows().forEach(r => { lr[r.k] = r; });
  const er = elRows().filter(e => e.price && lr[e.k]); if (er.length < 3) return null;
  /* Hjemmeladningens kr/kWh følger elprisen: hp = c0 + c1 · elpris (seneste 12 måneder = nutidens afgifter og tariffer). */
  const low = er.filter(e => e.k >= TAX_LOW_FROM), rec = (low.length >= 6 ? low : er).slice(-12), n = rec.length, mp = rec.reduce((a, e) => a + e.price / 100, 0) / n, mh = rec.reduce((a, e) => a + lr[e.k].hp, 0) / n;
  const vxx = rec.reduce((a, e) => a + (e.price / 100 - mp) ** 2, 0), c1 = vxx > 1e-6 ? rec.reduce((a, e) => a + (e.price / 100 - mp) * (lr[e.k].hp - mh), 0) / vxx : 0, c0 = mh - c1 * mp;
  const by = Array.from({length: 12}, () => []); er.forEach(e => by[+e.k.slice(5) - 1].push(e));
  const avg = (arr, f) => arr.reduce((a, x) => a + f(x), 0) / arr.length;
  const all = {home: avg(er, e => lr[e.k].home), pub: avg(er, e => lr[e.k].pub), house: avg(er, e => e.house), price: avg(er, e => e.price)};
  const wavg = (a, f) => { let t = 0, w = 0; a.slice().reverse().forEach((e, i) => { const q = habit ? 1 / 3 ** i : 1; t += q * f(e); w += q; }); return t / w; };
  const m = by.map(a => a.length ? {home: wavg(a, e => lr[e.k].home), pub: wavg(a, e => lr[e.k].pub), house: avg(a, e => e.house), price: avg(a, e => e.price), n: a.length} : Object.assign({n: 0}, all));
  const H = habit ? chgHabit() : null;
  if (H) m.forEach((x, i) => { if (H.last.some(k => +k.slice(5) - 1 === i)) return; const t = (x.home + x.pub) * H.f, q = x.home + x.pub ? x.pub / (x.home + x.pub) : 0, s = H.s12 > 0 ? Math.min(.95, q * H.now / H.s12) : q; x.pub = t * s; x.home = t - x.pub; });
  const hist = avg(m, x => x.price), O = habit ? elOutlook() : null, lift = O ? Math.min(2, Math.max(.5, O.ore / hist)) : 1; if (O) m.forEach(x => { x.price *= lift; });
  const last = ms[er[er.length - 1].k] || {};
  return {m, O, hist, lift, c0, c1, M: tillModel(), sub: +last.sub || 849, elSub: +last.elSub || 59, nData: er.length};
}
function estMonth(pf, k, pf2 = 1){ // pf2: elprisen i forhold til gennemsnittet
  const x0 = pf.m[+k.slice(5) - 1], x = Object.assign({}, x0, {price: x0.price * pf2}), pKr = x.price / 100, total = x.home + x.pub, hp = Math.max(0.3, pf.c0 + pf.c1 * pKr), till = tillRate(pf.M, pKr) * total;
  return {k, est: true, r: {k, home: x.home, pub: x.pub, total, hp, tillaeg: till, clever: pf.sub + till}, e: {k, house: x.house, price: x.price, sub: pf.elSub, kwh: x.house + x.home}};
}
/* Et kalenderår: faktisk forbrug og elpris, hvor appen har tal – ellers estimat. Abonnementer i dagens pris, og energitillægget
   estimeres statistisk i måneder fra før tillægget fandtes. */
function yearMonths(Y){
  const pf = chgProfile(false); if (!pf) return null; const lr = {}, el = {}; chgRows().forEach(r => { lr[r.k] = r; }); elRows().forEach(e => { el[e.k] = e; });
  return Array.from({length: 12}, (_, i) => { const k = Y + '-' + String(i + 1).padStart(2, '0'), r = lr[k], e = el[k];
    if (!(r && e && e.price)) return estMonth(pf, k);
    const till = pf.M && k >= pf.M.from ? r.tillaeg : tillRate(pf.M, e.price / 100) * r.total;
    return {k, est: false, r: Object.assign({}, r, {tillaeg: till, clever: pf.sub + till}), e: Object.assign({}, e, {sub: pf.elSub})}; });
}
function nextMonths(pf2){ const pf = chgProfile(); if (!pf) return null; const d = new Date();
  return Array.from({length: 12}, (_, i) => { const t = new Date(d.getFullYear(), d.getMonth() + 1 + i, 1); return estMonth(pf, ymKey(t.getFullYear(), t.getMonth()), pf2); }); }
const fcLabel = nm => `${ymNice(nm[0].k)}–${ymNice(nm[11].k)}`;
// Ladeaftalen over de næste 12 måneder: Clever One mod den billigste ladeaftale i listen (eller de faste forudsætninger).
function chgFc(){
  const nm = nextMonths(); if (!nm) return null; const P = chgP(), rows = nm.map(x => x.r), smx = {rows, n: 12};
  const alts = provList('lade').length ? provList('lade') : [{name: 'Betal pr. kWh hos andet selskab', fee: P.altBox, publicKr: P.altPublic}];
  const b = alts.map(p => ({p, y: provYear(p, smx)})).sort((a, c) => a.y - c.y)[0], sum = f => rows.reduce((a, r) => a + r[f], 0);
  return {nm, rows, clever: sum('clever'), best: b.y, bestName: b.p.name, diff: sum('clever') - b.y, kwh: sum('total'), pub: sum('pub'), till: sum('tillaeg'), pf: chgProfile()};
}
function fcNote(fc){
  const M = fc.pf.M;
  return `<p class="muted" style="font-size:12.5px;margin:8px 0 0">📈 <b>Helårsestimat ${esc(fcLabel(fc.nm))}:</b> ${fc.pf.O ? `elprisen følger markedets forventning: ca. <b>${(fc.pf.O.ore / 100).toFixed(2).replace('.', ',')} kr/kWh</b> for strømmen i snit mod ${(fc.pf.hist / 100).toFixed(2).replace('.', ',')} i jeres historik (hentet ${esc(dkDate(fc.pf.O.date))}), fordelt på måneder som i jeres tal. Hjemmeladning regnes til ca. <b>${(fc.rows.reduce((a, r) => a + r.home * r.hp, 0) / fc.rows.reduce((a, r) => a + r.home, 0)).toFixed(2).replace('.', ',')} kr/kWh</b> i alt med tarif og moms – jeres egen natpris fra elregningerne` : `elpris pr. måned er gennemsnittet af samme måned i jeres tal (${fc.pf.nData} måneder)`}, og opladningen følger jeres lademønster nu. ${M ? `Energitillægget er estimeret statistisk til ca. <b>${kr(fc.till)}</b> – ca. ${String(Math.round(M.a * 100) / 100).replace('.', ',')} kr pr. kWh for hver krone, elprisen ligger over ${String(M.b.toFixed(2)).replace('.', ',')} kr/kWh (ud fra ${M.n} måneder).` : 'Der er endnu for få måneder med energitillæg til at estimere det – det regnes som 0.'}</p>`;
}
/* ---------- EGEN LADEBOKS UDEN ABONNEMENT ----------
   Hvad havde opladningen kostet, hvis I ejede ladeboksen og intet abonnement havde? Hjemme: jeres faktiske elpris
   (Clevers modregning ÷ kWh). Ude: almindelig pris uden abonnement (ownPublic). Boksens købspris er ikke med. */
function ownBox(){
  const P = chgP(), op = +P.ownPublic > 0 ? +P.ownPublic : 3.6, rows = chgRows();
  if (!rows.length) return null;
  const own = (r, pp) => r.home * r.hp + r.pub * pp;
  const sum = (rs, pp) => ({n: rs.length, clever: rs.reduce((a, r) => a + r.clever, 0), own: rs.reduce((a, r) => a + own(r, pp == null ? op : pp), 0), est: rs.filter(r => r.est || r.hpEst).length, from: rs[0].k, to: rs[rs.length - 1].k});
  const years = {}; rows.forEach(r => (years[r.k.slice(0, 4)] = years[r.k.slice(0, 4)] || []).push(r));
  const last = rows.slice(-12), L = sum(last);
  return {op, last: L, lo: sum(last, 2.6), hi: sum(last, Math.max(op, 4.2)), years: Object.keys(years).sort().reverse().map(y => Object.assign({y}, sum(years[y]))),
    turned: L.n >= 6 && L.own < L.clever};
}
function ownBoxSection(){
  const o = ownBox(); if (!o) return '';
  const P = chgP(), res = x => { const d = x.own - x.clever; return d >= 0 ? `<span class="st-good">${esc(P.provider)} ${kr(d)} billigere</span>` : `<span class="st-warn">Egen boks ${kr(-d)} billigere</span>`; };
  const row = (t, sub, x, cur) => `<div class="prow${cur ? ' cur' : ''}"><div class="pn"><b>${t}</b> <span class="muted" style="font-size:12px">${sub}</span><br><span style="font-size:13px">${res(x)}</span><br><span class="muted" style="font-size:12px">${esc(P.provider)} ${kr(x.clever)} · egen boks ${kr(x.own)}${x.est ? ' · ' + x.est + ' md. med skøn' : ''}</span></div></div>`;
  const L = o.last, per = L.n < 12 ? ` (kun ${L.n} mdr.)` : '';
  return `<details class="fold provbox" id="ownBox" style="margin-top:8px"${o.turned ? ' open' : ''}><summary>Egen ladeboks uden abonnement – år for år${o.turned ? ` <span class="badge warn">Egen boks ${kr(L.own - L.clever < 0 ? L.clever - L.own : 0)} billigere</span>` : ` <span class="badge">${esc(P.provider)} ${kr(L.own - L.clever)} billigere</span>`}</summary>
    <p class="muted" style="font-size:13px;margin:6px 0">Hvad havde opladningen kostet, hvis I ejede ladeboksen og intet abonnement havde? Opdateres hver måned med de faktiske tal.</p>
    <div class="plist">${row('Seneste 12 måneder' + per, esc(ymNice(L.from)) + ' – ' + esc(ymNice(L.to)), L, true)}
      ${o.years.map(x => row(esc(x.y), x.n === 12 ? 'hele året' : x.n + ' mdr. med tal', x)).join('')}</div>
    <p class="muted" style="font-size:12px;margin:6px 0 0">Seneste 12 mdr. med anden pris ude: 2,60 kr/kWh → egen boks ${kr(o.lo.own)} · ${Math.max(o.op, 4.2).toFixed(2).replace('.', ',')} kr/kWh → ${kr(o.hi.own)}. ${esc(P.provider)}: abonnement + energitillæg. Egen boks: strømmen hjemme til jeres faktiske elpris (nettarif, afgift og moms med) + opladning ude til ${o.op.toFixed(2).replace('.', ',')} kr/kWh uden abonnement (ret under Forudsætninger). Boksens købspris (typisk 4.000–8.000 kr inkl. installation) er ikke med. Bliver egen boks billigere over de seneste 12 måneder, kommer det på huskelisten.</p></details>`;
}
function provSection(sm){
  const P = chgP(), fc = chgFc();
  if (!fc) return provBlock('lade', sm.clever, P.provider, 'Det I har nu – abonnement + energitillæg', p => provYear(p, sm), `Jeres forbrug de seneste ${sm.n} måneder hos andre udbydere.`);
  const smx = {rows: fc.rows, n: 12};
  return provBlock('lade', fc.clever, P.provider, 'Det I har nu – abonnement + estimeret energitillæg', p => provYear(p, smx),
    `Forventet pris for et helt år (${esc(fcLabel(fc.nm))}) med jeres forbrug – ca. ${fmt(fc.kwh - fc.pub)} kWh hjemme og ${fmt(fc.pub)} kWh ude. Strømmen hjemme regnes med jeres elpris måned for måned, medmindre udbyderen har en fast pris.`);
}
function elProvSection(){
  const nm = nextMonths(); if (!nm) return '';
  const P = chgP(), rows = nm.map(x => x.e), kwh = rows.reduce((a, r) => a + r.house, 0);
  return provBlock('el', elCur(rows), P.elProvider, `Det I har nu – strøm (spotpris + ${String(P.elMarkup).replace('.', ',')} øre) + abonnement`, p => elYear(p, rows),
    `Forventet pris for et helt år (${esc(fcLabel(nm))}) for strømmen til husstanden – ca. ${fmt(kwh)} kWh uden bilen – med de samme timepriser. Bilens strøm regnes med under opladningen og i den samlede sammenligning.`);
}
/* Samlet: hver ladeaftale × hvert elselskab, måned for måned.
   Clever One: abonnement + tillæg, bilens strøm modregnes. Andre ladeaftaler: bilens strøm til jeres elpris – den ændres med elselskabets pris. */
const carD = (L, E, r, e) => !L.cur && !(+L.homeKr > 0) && !(+L.incl > 0) && !E.cur ? r.home * (elEff(E, e) - e.price / 100) : 0;
function comboData(){
  const P = chgP();
  const Ls = [{id: 'cur', cur: true, name: P.provider}].concat(provList('lade')), Es = [{id: 'cur', cur: true, name: P.elProvider}].concat(provList('el'));
  const pairs = [];
  Ls.forEach(L => { let es = Es; const nd = String(L.needsEl || '').trim().toLowerCase();
    if (nd){ es = Es.filter(E => String(E.name || '').toLowerCase().includes(nd)); if (!es.length) es = [{id: 'need', cur: true, assumed: true, name: L.needsEl + ' (elpris ukendt – regnet som nu)'}]; }
    es.forEach(E => pairs.push({L, E})); });
  const cost = (pr, ms) => ms.reduce((a, {e, r}) => a + ladeMonth(pr.L, r) + elMonth(pr.E, e) + carD(pr.L, pr.E, r, e) + (+pr.E.setup || 0) / (PROV_SETUP_YEARS * 12), 0);
  return {pairs, cost};
}
// Bedste samlede kombination over de næste 12 måneder (helårsestimat) – bruges af kortet og huskelisten.
function comboBest(){
  const cd = comboData(), nm = nextMonths(); if (!nm || cd.pairs.length < 2) return null;
  const list = cd.pairs.map(pr => Object.assign({}, pr, {yr: cd.cost(pr, nm)})).sort((a, b) => a.yr - b.yr);
  const cur = list.find(x => x.L.cur && x.E.cur && !x.E.assumed);
  return cur ? {cd, nm, list, cur, best: list[0], gain: cur.yr - list[0].yr} : null;
}
const comboName = pr => `${pr.L.name} + ${pr.E.name}`;
function comboSection(){
  const cb = comboBest(); if (!cb) return '';
  const P = chgP(), {cd, nm, list, cur, best, gain} = cb;
  const ks = Object.keys((S.chg || {}).months || {}).sort(), y0 = +(ks[0] || nm[0].k).slice(0, 4), y1 = +nm[11].k.slice(0, 4), years = [];
  for (let y = y0; y <= y1; y++) years.push(y);
  const yrows = years.map(y => { const ms = yearMonths(y); if (!ms) return ''; const nA = ms.filter(m => !m.est).length, c = cd.cost(cur, ms);
    const b = cd.pairs.map(pr => ({pr, v: cd.cost(pr, ms)})).sort((a, b2) => a.v - b2.v)[0];
    const sv = c - b.v;
    return `<div class="prow"><div class="pn"><b>${y}</b> <span class="muted" style="font-size:12px">· ${nA === 12 ? 'faktiske tal' : nA ? `${nA} faktiske + ${12 - nA} estimerede mdr.` : 'estimat'}</span><br><span class="muted" style="font-size:12px">Billigst: ${esc(comboName(b.pr))}${sv > 0.5 ? ` – ${kr(b.v)}` : ''}</span></div>
      <div class="pv"><b>${kr(c)}</b><span class="muted" style="font-size:12px">det I har</span>${sv > 0.5 ? `<span class="st-good" style="font-size:12px">kunne spare ${kr(sv)}</span>` : '<span class="st-good" style="font-size:12px">✓ billigst</span>'}</div></div>`; }).join('');
  const lim = P.threshold;
  return `<div class="box" id="comboBox" style="margin-top:0"><h4>Samlet: opladning + el <span class="hint">helårsestimat ${esc(fcLabel(nm))}</span></h4>
    <p style="margin:4px 0 8px;font-size:13.5px">${gain > lim ? `⚠ Bedste kombination er <b>${esc(comboName(best))}</b> – ca. <b>${kr(gain)}/år</b> billigere end det, I har nu (${kr(cur.yr)}/år).`
      : gain > 0.5 ? `Bedste kombination er <b>${esc(comboName(best))}</b> – ca. ${kr(gain)}/år billigere end nu (${kr(cur.yr)}/år). Det er under jeres skift-grænse på ${kr(lim)}.`
      : `<span class="st-good">✓ Det, I har nu (${esc(comboName(cur))}), er den billigste kombination</span> – ${kr(cur.yr)}/år.`}</p>
    <div class="plist">${list.slice(0, 4).map((x, i) => `<div class="prow${x === cur ? ' cur' : ''}"><div class="pn"><b>${i + 1}. ${esc(x.L.name)}</b><br><span class="muted" style="font-size:12px">+ ${esc(x.E.name)}${x === cur ? ' · det I har nu' : ''}</span></div><div class="pv"><b>${kr(x.yr)}</b><span style="font-size:12px">${x === cur ? '<span class="muted">pr. år</span>' : x.yr < cur.yr ? `<span class="st-good">${kr(cur.yr - x.yr)} billigere</span>` : `<span class="muted">${kr(x.yr - cur.yr)} dyrere</span>`}</span></div></div>`).join('')}
      ${list.indexOf(cur) >= 4 ? `<div class="prow cur"><div class="pn"><b>${list.indexOf(cur) + 1}. ${esc(cur.L.name)}</b><br><span class="muted" style="font-size:12px">+ ${esc(cur.E.name)} · det I har nu</span></div><div class="pv"><b>${kr(cur.yr)}</b></div></div>` : ''}</div>
    <details class="fold" style="margin-top:8px"><summary>År for år – tilbage og frem</summary>
      <div class="plist" style="margin-top:6px">${yrows}</div>
      <p class="muted" style="font-size:12px;margin:6px 0 0">Hvert år regnes som et helt år med nutidens priser og vilkår: jeres faktiske forbrug og elpriser, hvor appen har tal, ellers et estimat ud fra samme måned andre år. Energitillægget er det faktiske, hvor det findes, og ellers estimeret statistisk ud fra elprisen.</p></details>
    <p class="muted" style="font-size:12px;margin:6px 0 0">Alle ${cd.pairs.length} kombinationer af ladeaftaler og elselskaber holdes op mod hinanden. Strømmen til bilen hjemme regnes med jeres elpris (rettet for elselskabets pris), undtagen hos ${esc(P.provider)}, hvor den modregnes. Krav om bestemt elselskab respekteres.</p></div>`;
}
function provModal(id, cat){
  const isNew = !id, p = isNew ? {kind: 'tilbud', cat} : Object.assign({}, ((S.chg || {}).providers || {})[id]);
  cat = provCat(p);
  const v = x => x == null || x === '' ? '' : String(x).replace('.', ',');
  const f = (k, l, h, ph) => `<label class="field">${l}<input class="inp num" id="pv-${k}" inputmode="decimal" value="${v(p[k])}"${ph ? ` placeholder="${esc(ph)}"` : ''}>${h ? `<small class="muted">${h}</small>` : ''}</label>`;
  const lid = provLid(id, cat), keys = cat === 'el' ? ['fee', 'markup', 'fixedKr', 'setup', 'binding'] : ['fee', 'publicKr', 'homeKr', 'homeAdd', 'incl', 'excessKr', 'setup', 'binding'];
  const fields = cat === 'el'
    ? `<div class="row2" style="margin-top:10px">${f('fee', 'Abonnement (kr/md)')}${f('markup', 'Tillæg til spotprisen (øre/kWh)', 'inkl. moms')}</div>
       <div class="row2" style="margin-top:10px">${f('fixedKr', 'Fast elpris (kr/kWh)', 'kun strømmen – tom = spotpris', 'spotpris')}${f('binding', 'Binding (måneder)')}</div>
       <label class="field" style="margin-top:10px;max-width:260px">${'Oprettelse / gebyr (kr, engang)'}<input class="inp num" id="pv-setup" inputmode="decimal" value="${v(p.setup)}"></label>`
    : `<div class="row2" style="margin-top:10px">${f('fee', 'Fast pris pr. måned (kr)', 'abonnement, leje eller service')}${f('publicKr', 'Opladning ude (kr/kWh)', 'fx lynladning hos udbyderen')}</div>
       <div class="row2" style="margin-top:10px">${f('homeKr', 'Fast pris hjemme (kr/kWh)', 'tom = jeres egen elpris', 'jeres elpris')}${f('homeAdd', 'Tillæg hjemme (kr/kWh)', 'oven i jeres elpris')}</div>
       <div class="row2" style="margin-top:10px">${f('incl', 'kWh inkluderet pr. måned', 'kun ved fast-pris-abonnementer')}${f('excessKr', 'Pris over inkluderet (kr/kWh)', 'tom = jeres elpris')}</div>
       <div class="row2" style="margin-top:10px">${f('setup', 'Etablering / køb (kr, engang)', 'fordeles over ' + PROV_SETUP_YEARS + ' år')}${f('binding', 'Binding (måneder)')}</div>
       <label class="chk" style="margin-top:10px"><input type="checkbox" id="pv-till" ${p.till ? 'checked' : ''}><span>Energitillæg på de inkluderede kWh, når elprisen er høj (som Clevers)</span></label>
       <label class="field" style="margin-top:10px">Kræver elaftale hos (valgfrit)<input class="inp" id="pv-needsEl" value="${esc(p.needsEl || '')}" placeholder="fx Norlys"><small class="muted">bruges i den samlede sammenligning</small></label>`;
  const reopen = () => setTimeout(() => { const b = $('#provBox-' + cat); if (b) b.open = true; }, 50);
  openModal(`<h2>${isNew ? (cat === 'el' ? 'Tilføj eltilbud' : 'Tilføj ladetilbud') : esc(p.name || 'Udbyder')}</h2><p class="muted" style="margin:0 0 10px">Udfyld de priser, der står i tilbuddet. Tomme felter tæller som 0.</p>
    <div class="row2"><label class="field">${cat === 'el' ? 'Elselskab / produkt' : 'Udbyder / aftale'}<input class="inp" id="pv-name" value="${esc(p.name || '')}" placeholder="${cat === 'el' ? 'fx Selskab X – spot' : 'fx OK – lejet ladeboks'}"></label>
    <label class="field">Type<select class="inp" id="pv-kind"><option value="tilbud"${p.kind !== 'marked' ? ' selected' : ''}>Mit tilbud</option><option value="marked"${p.kind === 'marked' ? ' selected' : ''}>Markedspris</option></select></label></div>
    ${fields}
    <label class="field" style="margin-top:10px">Note<input class="inp" id="pv-note" value="${esc(p.note || '')}" placeholder="fx kræver elaftale hos selskabet"></label>
    <label class="field" style="margin-top:10px">Kilde<input class="inp" id="pv-src" value="${esc(p.src || '')}" placeholder="fx link eller 'tilbud pr. mail'"></label>
    ${isNew ? '<p class="muted" style="font-size:12.5px;margin:10px 0 0">Når tilbuddet er gemt, kan du – hvis du vil – vedhæfte dokumentet, så Claude læser priserne.</p>'
      : `<details class="fold" style="margin-top:12px"${nDocsOf(lid) ? ' open' : ''}><summary>📎 Vedhæft tilbuddet (valgfrit)</summary><p class="muted" style="font-size:12.5px;margin:6px 0">Kun hvis du selv vælger det: vedhæfter du tilbuddet, læser Claude priserne ${esc(readWhen())} og retter felterne ovenfor, så sammenligningen bliver mere præcis.</p>${docsHtml(lid)}</details>`}
    <div class="acts">${isNew ? '' : '<button class="btn danger" data-act="pvDel">Fjern</button>'}<span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="pvSave">Gem</button></div>`, () => {
    MODAL_ACTS = {
      pvSave(){
        const name = $('#pv-name').value.trim(); if (!name){ toast('Skriv udbyderens navn'); return; }
        const n = k => { const t = $('#pv-' + k).value.trim(); return t === '' ? null : parseNum(t); };
        const nid = id || uid(), old = ((S.chg || {}).providers || {})[nid] || {};
        const rec = Object.assign({}, old, {cat, name, kind: $('#pv-kind').value, note: $('#pv-note').value.trim(), src: $('#pv-src').value.trim(), date: todayStr()});
        keys.forEach(k => { rec[k] = n(k); }); if ($('#pv-needsEl')) rec.needsEl = $('#pv-needsEl').value.trim(); if ($('#pv-till')) rec.till = $('#pv-till').checked;
        S.chg = Object.assign({months: {}}, S.chg); S.chg.providers = Object.assign({}, S.chg.providers, {[nid]: rec}); saveChg();
        render(); if (isNew && rec.kind === 'tilbud'){ provModal(nid); toast('Gemt – du kan nu vedhæfte tilbuddet, hvis du vil'); } else { closeModal(); toast('Gemt'); }
        reopen();
      },
      pvDel(){ S.chg = Object.assign({months: {}}, S.chg); const pr = Object.assign({}, S.chg.providers);
        if (pr[id] && pr[id].kind === 'marked') pr[id] = Object.assign({}, pr[id], {hidden: true}); else delete pr[id];
        S.chg.providers = pr; saveChg(); closeModal(); render(); reopen(); toast('Fjernet fra listen'); }
    };
  });
}

/* ---------- PRØV ET SKIFT ----------
   Viser effekten af en ny ladeaftale og/eller et nyt elselskab. Ændrer aldrig i budgettet.
   Hos Clever One modregnes strømmen til bilen på elregningen. Skifter man, falder ladeposten, mens el-posten stiger. */
const SIM_LEAVE = 2000;
function simState(){
  if (!S.sim){ let o = {}; try { o = JSON.parse(store.get('budget.sim') || '{}') || {}; } catch (e){} S.sim = o; }
  return S.sim;
}
function simBase(pf2){
  const nm = nextMonths(pf2); if (!nm) return null; const s = f => nm.reduce((a, x) => a + f(x), 0);
  const tot = s(x => x.r.total), pub = s(x => x.r.pub), kmH = parseNum(String(S.hh.car1km || '')) || 0;
  return {nm, tot, share: tot ? pub / tot : 0, km: kmH > 0 ? kmH : Math.round(tot / 0.2 / 1000) * 1000, kmKnown: kmH > 0};
}
// Månederne med en anden kørsel (f = km i forhold til nu) og en anden andel opladet ude
function simMonths(base, f, share){
  return base.nm.map(({k, r, e}) => { const total = r.total * f, pub = base.share > 0 ? Math.min(total, r.pub * f * share / base.share) : total * share, till = r.total ? r.tillaeg / r.total * total : 0;
    return {k, e, r: Object.assign({}, r, {total, pub, home: total - pub, tillaeg: till, clever: r.clever - r.tillaeg + till})}; });
}
const simPay = (L, E, x) => { const q = ladeParts(L, x.r); return {lade: q.fee + q.pub, el: elMonth(E, x.e) + q.home + carD(L, E, x.r, x.e)}; };
const simYear = (L, E, ms) => ms.reduce((a, x) => { const q = simPay(L, E, x); return a + q.lade + q.el; }, 0);
// Hvor mange km om året skal der køres, før den nuværende ladeaftale er billigst? Engangsudgifter er fordelt over 5 år.
function simBreak(L, E, base, share, once){
  const cur = {cur: true}, d = f => { const ms = simMonths(base, f, share); return simYear(L, E, ms) + once / PROV_SETUP_YEARS - simYear(cur, E, ms); };
  if (d(0) >= 0) return 0; let hi = 0.25; while (hi < 8 && d(hi) < 0) hi += 0.25; if (hi >= 8) return null;
  let lo = hi - 0.25; for (let i = 0; i < 30; i++){ const m = (lo + hi) / 2; if (d(m) < 0) lo = m; else hi = m; } return Math.round(hi * base.km / 500) * 500;
}
function simElFor(L, id){
  const P = chgP(), all = [{id: 'cur', cur: true, name: P.elProvider}].concat(provList('el')), nd = String(L.needsEl || '').trim().toLowerCase();
  if (nd){ const m = all.filter(E => String(E.name || '').toLowerCase().includes(nd)); return m.find(E => E.id === id) || m[0] || {id: 'need', cur: true, name: L.needsEl + ' (elpris ukendt – regnet som nu)'}; }
  return all.find(E => E.id === id) || all[0];
}
function simCalc(){
  const s = simState(), pf2 = +s.price || 1, base = simBase(pf2); if (!base) return null;
  const P = chgP(), b = B(), Ls = [{id: 'cur', cur: true, name: P.provider}].concat(provList('lade')), curE = {id: 'cur', cur: true, name: P.elProvider};
  const km = +s.km > 0 ? +s.km : base.km, share = s.share != null && s.share !== '' ? Math.min(100, Math.max(0, +s.share)) / 100 : base.share;
  const ms = simMonths(base, km / base.km, share), now = simYear(Ls[0], curE, ms);
  const list = Ls.slice(1).map(L => { const E = simElFor(L, s.E || 'cur'); const o1 = (+L.setup || 0) + (+E.setup || 0) + leave(s); return {L, E, once: o1, yr: simYear(L, E, ms) + o1 / PROV_SETUP_YEARS, be: simBreak(L, curE, base, share, o1)}; }).sort((a, c) => a.yr - c.yr);
  const L = Ls.find(x => x.id === s.L) || (list[0] ? list[0].L : Ls[0]), E = simElFor(L, s.E || 'cur'), yr = simYear(L, E, ms), once = L.cur ? +E.setup || 0 : (+L.setup || 0) + (+E.setup || 0) + leave(s);
  const avg = (l, e, k) => ms.reduce((a, x) => a + simPay(l, e, x)[k], 0) / 12, t = new Date(), same = +b.year === t.getFullYear();
  const from = s.from != null && s.from !== '' ? +s.from : same ? Math.min(11, t.getMonth() + 2) : 0;
  const yrEff = ms.filter(x => +x.k.slice(5) - 1 >= from).reduce((a, x) => { const n = simPay(L, E, x), c = simPay(Ls[0], curE, x); return a + c.lade + c.el - n.lade - n.el; }, 0);
  return {s, base, pf2, km, share, ms, now, list, L, E, yr, once, save: now - yr, from, yrEff, res: calc(b).res, Ls,
    lade: [avg(Ls[0], curE, 'lade'), avg(L, E, 'lade')], el: [avg(Ls[0], curE, 'el'), avg(L, E, 'el')],
    be: L.cur ? null : simBreak(L, curE, base, share, once), beHome: L.cur ? null : simBreak(L, curE, base, 0, once)};
}
function leave(s){ return s.leave != null && s.leave !== '' ? Math.max(0, +s.leave || 0) : SIM_LEAVE; }
const simBe = v => v == null ? 'aldrig ved den elpris' : v === 0 ? 'altid' : 'over ca. ' + fmt(v) + ' km/år';
function simOut(x){
  const P = chgP(), b = B(), chg = !(x.L.cur && x.E.cur), pay = x.save > 0 && x.once > 0 ? Math.ceil(x.once / (x.save / 12)) : 0, nr = x.res + x.yrEff - x.once, sg = v => (v >= 0 ? '+' : '') + kr(v);
  const kwh = v => v ? ` (${fmt(Math.round(v * x.base.tot / x.base.km / 50) * 50)} kWh)` : '';
  const line = (n, a) => { const d = a[1] - a[0]; return `<div class="prow"><div class="pn">${n}</div><div class="pv"><b>${Math.abs(d) < .5 ? 'uændret' : (d > 0 ? 'stiger ' : 'falder ') + kr(Math.abs(d)) + '/md'}</b></div></div>`; };
  return `${chg ? `<div class="tiles t3">${tile(x.save >= 0 ? 'Besparelse' : 'Merpris', `<span class="${x.save >= 0 ? 'st-good' : 'st-crit'}">${kr(Math.abs(x.save))}</span>`, `pr. år · ${kr(Math.abs(x.save) / 12)}/md`)}${tile('Engangsudgift', kr(x.once), x.once ? pay ? `tjent ind på ca. ${pay} mdr.` : 'tjenes ikke ind' : 'ingen')}${tile('Årets resultat ' + esc(b.year), `<span class="${nr < -DEFICIT_LIMIT ? 'st-crit' : 'st-good'}">${sg(nr)}</span>`, `nu ${sg(x.res)} · skift fra ${MONL[x.from]}`)}</div>
    <h4 style="margin:14px 0 4px;font-size:14px">Sådan flytter pengene sig i budgettet <span class="hint">gennemsnit pr. måned</span></h4>
    <div class="plist">${line('Ladeaftalen', x.lade)}${line('Elregningen', x.el)}</div>
    <p class="muted" style="font-size:12.5px;margin:6px 0 0">${x.L.cur ? '' : `Elregningen stiger, fordi ${esc(P.provider)} ikke længere modregner strømmen til bilen. `}Intet ændres i budgettet – det er kun en beregning.</p>
    ${x.L.cur ? '' : `<div class="banner" style="margin:12px 0 0">🚗 Mod ${esc(x.L.name)} er ${esc(P.provider)} først billigst <b>${simBe(x.be)}</b>${kwh(x.be)} med ${Math.round(x.share * 100)} % opladet ude – og <b>${simBe(x.beHome)}</b>${kwh(x.beHome)}, hvis alt lades hjemme. Her er regnet med ${fmt(x.km)} km/år${kwh(x.km)}.</div>`}` : '<p class="muted" style="margin:8px 0">Vælg en anden ladeaftale eller et andet elselskab for at se effekten.</p>'}
    <h4 style="margin:14px 0 4px;font-size:14px">Alle ladeaftaler med de samme tal <span class="hint">opladning + strøm pr. år, engangsudgift fordelt over ${PROV_SETUP_YEARS} år</span></h4>
    <div class="plist"><div class="prow cur"><div class="pn"><b>${esc(P.provider)}</b><br><span class="muted" style="font-size:12px">det I har nu</span></div><div class="pv"><b>${kr(x.now)}</b></div></div>
    ${x.list.map(o => `<div class="prow"><div class="pn"><b>${esc(o.L.name)}</b><br><span class="muted" style="font-size:12px">+ ${esc(o.E.name)} · engang ${kr(o.once)}<br>${esc(P.provider)} billigst: ${simBe(o.be)}</span></div><div class="pv"><b>${kr(o.yr)}</b><span style="font-size:12px">${o.yr < x.now ? `<span class="st-good">${kr(x.now - o.yr)} billigere</span>` : `<span class="muted">${kr(o.yr - x.now)} dyrere</span>`}</span>${o.L.id === x.L.id ? '<span class="badge">valgt</span>' : `<button class="btn ghost small" data-act="simPick" data-id="${esc(o.L.id)}">Vælg</button>`}</div></div>`).join('')}</div>`;
}
function simCard(){
  const x = simCalc(); if (!x || !x.list.length) return '';
  const P = chgP(), b = B(), avgP = x.ms.reduce((a, m) => a + m.e.price, 0) / 12 / 100 / x.pf2, per = x.base.km ? x.base.tot / x.base.km * 100 : 0, nd = !!x.L.needsEl;
  const opt = (v, t, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(t)}</option>`;
  const num = (k, l, v, h) => `<label class="field">${l}<input class="inp num" data-sim="${k}" inputmode="decimal" value="${v}">${h ? `<small class="muted">${h}</small>` : ''}</label>`;
  return `<div class="card" id="simCard"><h2>Prøv et skift <span class="hint">effekt af ny ladeaftale eller nyt elselskab</span></h2>
    <div class="row2"><label class="field">Ladeaftale<select class="inp" data-sim="L">${x.Ls.map(L => opt(L.id, L.name + (L.cur ? ' (nu)' : ''), L.id === x.L.id)).join('')}</select></label>
    <label class="field">Elselskab<select class="inp" data-sim="E"${nd ? ' disabled' : ''}>${nd ? opt(x.E.id, x.E.name, true) : [{id: 'cur', name: P.elProvider + ' (nu)'}].concat(provList('el')).map(E => opt(E.id, E.name, E.id === x.E.id)).join('')}</select>${nd ? `<small class="muted">ladeaftalen kræver ${esc(x.L.needsEl)}</small>` : ''}</label></div>
    <div class="row2" style="margin-top:10px">${num('km', 'Kørsel i elbilen (km/år)', fmt(x.km), x.base.kmKnown ? `jeres forbrug svarer til ${fmt(per)} kWh pr. 100 km` : 'skøn ud fra 20 kWh pr. 100 km')}${num('share', 'Opladet ude (%)', Math.round(x.share * 100), `nu ca. ${Math.round(x.base.share * 100)} %`)}</div>
    <div class="row2" style="margin-top:10px"><label class="field">Elpris<select class="inp" data-sim="price">${[[.8, '20 % lavere'], [1, 'Som forventet'], [1.25, '25 % højere'], [1.5, '50 % højere'], [2, 'Dobbelt']].map(([v, t]) => opt(v, `${t} (${(avgP * v).toFixed(2).replace('.', ',')} kr/kWh)`, v === x.pf2)).join('')}</select></label>
    <label class="field">Skift fra<select class="inp" data-sim="from">${MONL.map((m, i) => opt(i, m + ' ' + b.year, i === x.from)).join('')}</select></label></div>
    <div class="row2" style="margin-top:10px">${num('leave', 'Nedtagning af nuværende boks (kr)', fmt(leave(x.s)), 'ca. 2.000–3.300 kr hos Clever')}<div class="field" style="justify-content:flex-end"><button class="btn small ghost" data-act="simReset">Nulstil til jeres tal</button></div></div>
    <div id="simOut" style="margin-top:14px">${simOut(x)}</div></div>`;
}
document.addEventListener('change', e => { const k = e.target && e.target.dataset && e.target.dataset.sim; if (!k) return;
  const s = simState(), v = e.target.value.trim(); s[k] = k === 'L' || k === 'E' ? v : v === '' ? '' : k === 'price' || k === 'from' ? +v : parseNum(v); store.set('budget.sim', JSON.stringify(s)); simDraw(); });
function simDraw(){ const c = $('#simCard'); if (c) c.outerHTML = simCard(); }

const ELSEG = [['o', 'Overblik'], ['s', 'Sammenlign'], ['p', 'Prøv skift'], ['v', 'Vaner']];
function vEl(){
  const P = chgP(), sm = chgSummary();
  return `<h1>El og opladning</h1><p class="sub">${esc(P.provider)} (ladeabonnement) og ${esc(P.elProvider)} (elregning). Tallene hentes hver måned fra jeres mails af en planlagt opgave.</p>` + (!sm ? chgCard() : segBar('el', ELSEG, 'El og opladning') + segPanel('el', ELSEG, 'o', chgCard()) + segPanel('el', ELSEG, 's', `<div class="card" id="cmpCard"><h2>Sammenlign <span class="hint">andre aftaler med jeres forbrug</span></h2>${comboSection()}${provSection(sm)}${elProvSection()}${ownBoxSection()}</div>`) + segPanel('el', ELSEG, 'p', simCard()) + segPanel('el', ELSEG, 'v', habitCard()));
}
/* ---------- DAGLIGVARER (fra Spisekammeret – kun til orientering) ----------
   Læser dokumentet spisekammeret/forbrug. Tallene må ALDRIG indgå i budgetter, årets resultat,
   afstemning, huskelisten, fanetællere eller andre beregninger – brug kun S.pantry her. */
function grData(){ const d = S.pantry; const ms = d && d.months && typeof d.months === 'object' ? d.months : null;
  return ms && Object.keys(ms).some(k => /^\d{4}-\d{2}$/.test(k)) ? {d, ms} : null; }
function grWindow(ms){ const now = new Date(); let end = ymKey(now.getFullYear(), now.getMonth());
  const last = Object.keys(ms).filter(k => /^\d{4}-\d{2}$/.test(k)).sort().pop(); if (last > end) end = last;
  const [y, m] = end.split('-').map(Number), out = [];
  for (let i = 11; i >= 0; i--){ const t = new Date(y, m - 1 - i, 1); out.push(ymKey(t.getFullYear(), t.getMonth())); }
  return out; }
const grN = v => { const n = +v; return isFinite(n) ? n : 0; };
function grBars(obj, total, col){
  const xs = Object.entries(obj || {}).map(([n, v]) => [n, grN(v)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  if (!xs.length) return '<p class="muted" style="margin:0">Ingen tal.</p>';
  const max = xs[0][1], tot = total || sum(xs.map(x => x[1]));
  return xs.map(([n, v]) => `<div class="hbar" data-tip="${esc(n)}: ${kr(v)}${tot ? ' (' + Math.round(v / tot * 100) + ' %)' : ''}"><span class="lb">${esc(n)}</span><span class="tr"><i style="width:${(v / max * 100).toFixed(1)}%${col ? ';background:' + col : ''}"></i></span><span class="vl">${fmt(v)}${tot ? ` <span class="muted">${Math.round(v / tot * 100)}%</span>` : ''}</span></div>`).join(''); }
function grLink(d){ const u = String((d && d.link) || ''); return /^https:\/\/[^\s"'<>]+$/.test(u) ? `<a class="btn small" href="${esc(u)}" target="_blank" rel="noopener noreferrer">Åbn Spisekammeret ↗</a>` : ''; }
function vGroceries(){
  const g = grData();
  const head = `<div class="inline" style="justify-content:space-between;align-items:flex-start;gap:10px"><div><h1>Dagligvarer</h1><p class="sub keep" style="margin-bottom:0">Forbrug fra Spisekammeret · <b>kun til orientering</b> – tallene indgår ikke i budget, årets resultat, afstemning eller huskeliste.</p></div>${grLink(S.pantry)}</div>`;
  if (!g) return head + `<div class="card empty" style="margin-top:16px"><div class="big">🫙</div><p>Tallene kommer fra Spisekammeret, når der er scannet boner.</p><p class="muted" style="font-size:13px;margin:0">En planlagt opgave overfører forbruget hver uge.</p></div>`;
  const {d, ms} = g, W = grWindow(ms), M = k => ms[k] || null;
  const rows = W.map(k => { const x = M(k) || {}; const tot = grN(x.total), occ = Math.max(0, grN(x.occasions)), nor = x.normal != null ? Math.max(0, grN(x.normal)) : Math.max(0, tot - occ); return {k, x, has: !!M(k), tot, nor, occ}; });
  const withData = rows.filter(r => r.has);
  if (!S.grM || !ms[S.grM]) S.grM = (withData[withData.length - 1] || {}).k || W[11];
  const sel = S.grM, sx = M(sel) || {};
  const max = niceMax(Math.max(1, ...rows.map(r => r.nor + r.occ)));
  const sumNor = sum(withData.map(r => r.nor)), sumOcc = sum(withData.map(r => r.occ)), nMon = withData.length;
  const waste12 = sum(withData.map(r => grN(r.x.wastedKr))), saved12 = sum(withData.map(r => grN(r.x.savedKr)));
  const occ12 = {}, occMon = {};
  withData.forEach(r => Object.entries(r.x.byOccasion || {}).forEach(([n, v]) => { v = grN(v); if (v <= 0) return; occ12[n] = (occ12[n] || 0) + v; (occMon[n] = occMon[n] || []).push(ymNice(r.k)); }));
  const occList = Object.entries(occ12).sort((a, b) => b[1] - a[1]), occMax = occList.length ? occList[0][1] : 1;
  const chart = `<div class="grcols" role="group" aria-label="Forbrug pr. måned – vælg en måned">${rows.map(r => { const h = v => (v / max * 100).toFixed(1) + '%';
      return `<button class="grcol ${r.k === sel ? 'on' : ''}" data-act="grMonth" data-k="${r.k}" ${r.has ? '' : 'disabled style="cursor:default"'} aria-label="${ymLabel(r.k)}: ${kr(r.tot)}" data-tip="<b>${ymLabel(r.k)}</b>${r.has ? `<br>Almindeligt: ${kr(r.nor)}<br>Højtider og fester: ${kr(r.occ)}<br>I alt: ${kr(r.tot)} · ${grN(r.x.n)} køb` : '<br>Ingen boner'}">${r.has ? `<span class="v">${(r.tot / 1000).toFixed(1).replace('.', ',')}K</span>` : ''}${r.occ > 0 ? `<i class="o" style="height:${h(r.occ)}"></i>` : ''}${r.nor > 0 ? `<i class="n" style="height:${h(r.nor)}"></i>` : ''}</button>`; }).join('')}</div>
    <div class="grlab">${rows.map(r => { const m = +r.k.slice(5) - 1; return `<span class="${r.k === sel ? 'on' : ''}"><span class="hide-m">${MON[m]}</span><span class="tl-s">${MON[m][0]}</span></span>`; }).join('')}</div>`;
  const idx = W.indexOf(sel), prev = withData.filter(r => r.k < sel).pop(), next = withData.find(r => r.k > sel);
  const sTot = grN(sx.total), food = grN(sx.food), non = grN(sx.nonfood), fn = food + non, diff = grN(sx.diff);
  const sOcc = Object.entries(sx.byOccasion || {}).filter(([, v]) => grN(v) > 0);
  return head + `
  <div class="tiles t4" style="margin-top:16px">${tile('Almindeligt pr. måned', kr(nMon ? sumNor / nMon : 0), 'snit af ' + nMon + ' ' + (nMon === 1 ? 'måned' : 'måneder') + ' med boner')}${tile('Højtider og fester', kr(sumOcc), 'seneste 12 måneder')}${tile('I alt 12 måneder', kr(sumNor + sumOcc), (sumNor + sumOcc) ? Math.round(sumOcc / (sumNor + sumOcc) * 100) + ' % til anledninger' : '')}${tile('Madspild', kr(waste12), saved12 ? 'reddet for ' + kr(saved12) : 'seneste 12 måneder')}</div>
  <div class="card"><h2>Forbrug pr. måned</h2><div class="legend"><span><i style="background:var(--s1)"></i>Almindeligt forbrug</span><span><i style="background:var(--s2)"></i>Højtider og fester</span></div>${chart}<p class="muted" style="font-size:12.5px;margin:8px 0 0">Tryk på en måned for at se fordelingen.</p></div>
  <div class="card"><h2>Anledninger</h2>${occList.length ? occList.map(([n, v]) => `<div class="hbar" data-tip="${esc(n)}: ${kr(v)} · ${esc(occMon[n].join(', '))}"><span class="lb">${esc(n)}</span><span class="tr"><i style="width:${(v / occMax * 100).toFixed(1)}%;background:var(--s2)"></i></span><span class="vl">${fmt(v)}</span></div>`).join('') + `<p class="muted" style="font-size:12.5px;margin:8px 0 0">Seneste 12 måneder. Køb markeret med en anledning i Spisekammeret.</p>` : '<p class="muted" style="margin:0">Ingen køb til højtider eller fester de seneste 12 måneder.</p>'}</div>
  <div class="card"><div class="grnav"><button class="btn ghost small" data-act="grMonth" data-k="${prev ? prev.k : ''}" ${prev ? '' : 'disabled'} aria-label="Forrige måned">‹</button><h2 style="text-align:center">${ymLabel(sel).replace(/^./, c => c.toUpperCase())}</h2><button class="btn ghost small" data-act="grMonth" data-k="${next ? next.k : ''}" ${next ? '' : 'disabled'} aria-label="Næste måned">›</button></div>
    <div class="tiles t4">${tile('I alt', kr(sTot), grN(sx.n) + ' køb')}${tile('Almindeligt', kr(sx.normal != null ? grN(sx.normal) : sTot - grN(sx.occasions)), sOcc.length ? 'højtider/fester ' + kr(grN(sx.occasions)) : 'ingen anledninger')}${tile('Smidt ud', kr(grN(sx.wastedKr)), 'reddet for ' + kr(grN(sx.savedKr)))}${tile('Rabat og pant', kr(diff), diff < 0 ? 'trukket fra bonerne' : diff > 0 ? 'ud over varelinjerne' : 'ingen')}</div>
    ${fn > 0 ? `<div style="margin-bottom:14px"><div class="inline" style="justify-content:space-between;font-size:13px"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:var(--s1);margin-right:6px"></i>Mad og drikke ${kr(food)} (${Math.round(food / fn * 100)} %)</span><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:var(--s2);margin-right:6px"></i>Andet ${kr(non)} (${Math.round(non / fn * 100)} %)</span></div><div class="split" role="img" aria-label="Mad ${Math.round(food / fn * 100)} %, andet ${Math.round(non / fn * 100)} %"><i style="width:${(food / fn * 100).toFixed(1)}%;background:var(--s1)"></i><i style="width:${(non / fn * 100).toFixed(1)}%;background:var(--s2)"></i></div><p class="muted" style="font-size:12px;margin:0">Andet = husholdning, personlig pleje m.m.</p></div>` : ''}
    ${sOcc.length ? `<h3 style="font-size:14px;margin:4px 0 6px">Anledninger i måneden</h3>${grBars(sx.byOccasion, sTot, 'var(--s2)')}` : ''}
    <div class="grid2" style="margin-top:12px"><div><h3 style="font-size:14px;margin:0 0 6px">Kategorier</h3>${grBars(sx.byCat)}</div><div><h3 style="font-size:14px;margin:0 0 6px">Butikker</h3>${grBars(sx.byStore)}</div></div>
  </div>
  <p class="muted" style="font-size:12.5px">Kun til orientering. Tallene overføres ugentligt fra Spisekammeret; “Højtider og fester” er køb, der er markeret med en anledning.${d.updatedAt && !isNaN(new Date(d.updatedAt)) ? ' · Opdateret ' + new Date(d.updatedAt).toLocaleDateString('da-DK', {day: 'numeric', month: 'long', year: 'numeric'}) : ''}</p>`;
}
/* ---------- DOKUMENTKALENDER ----------
   De papirer, der kommer hvert år. Uploades de, læser Claude dem (planlagt den 26. – eller med “Bed Claude læse nu”). */
const isoD = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dShort = d => d.getDate() + '. ' + MONL[d.getMonth()].slice(0, 3);
function papersFor(Y){
  const now = new Date(), docsOf = k => (S.docs.lines || {})[k] || [], since = (k, ds) => docsOf(k).filter(d => String(d.date || '') >= ds), rows = [];
  const add = o => { o.miss = o.both ? whoMissing(o.docs) : o.need || []; o.present = o.need ? !o.need.length : (o.docs.length > 0 && !o.miss.length) || !!o.done; if (o.both && o.miss.length && o.docs.length && o.rem) o.rem += ` – mangler ${o.miss.join(' og ')}`; o.unread = o.docs.filter(d => String(d.id).startsWith('gh:') && !docRead(o.lid, d)).length; o.read = o.present && !o.unread;
    o.due = !o.present && now >= o.from && now <= o.to; o.missed = !o.present && now > o.to; rows.push(o); };
  const ml = (mortgageLines(remBudget())[0] || {}).l;
  if (ml) add({k: 'loan', ic: '🏡', lid: ml.id, name: `Årsoversigt ${Y - 1} fra ${/totalkredit/i.test(ml.name) ? 'Totalkredit' : 'realkreditinstituttet'}`, why: 'renter til skatten, restgæld og realkredit-tjek', rem: `Upload årsoversigten for ${Y - 1} fra ${/totalkredit/i.test(ml.name) ? 'Totalkredit' : 'realkreditinstituttet'} (kommer omkring 10. januar) – Claude læser renter og restgæld til skatten og realkredit-tjekket`, exp: new Date(Y, 0, 10), from: new Date(Y, 0, 10), to: new Date(Y, 3, 30, 23, 59), docs: since(ml.id, Y + '-01-01')});
  add({k: 'prop', ic: '🏘', lid: 'ejendomsskat-' + Y, name: `Ejendomsskattebillet ${Y}`, why: 'Claude tjekker beløbet mod budgettet', rem: `Upload ejendomsskattebilletten for ${Y} (findes på borger.dk/kommunen eller i e-Boks) – Claude tjekker beløbet mod budgettet`, exp: new Date(Y, 0, 5), from: new Date(Y, 0, 15), to: new Date(Y, 3, 30, 23, 59), docs: docsOf('ejendomsskat-' + Y)});
  add({k: 'pens', ic: '🧓', lid: 'pension-' + Y, name: `Pensionsoversigt ${Y} (PensionsInfo)`, both: true, why: 'opsparing og dækninger mod jeres forsikringer', rem: `Hent pensionsoversigten på pensionsinfo.dk for jer begge (én hver) og upload dem – Claude tjekker opsparing og dækninger`, exp: new Date(Y, 2, 1), from: new Date(Y, 2, 15), to: new Date(Y, 5, 30, 23, 59), docs: docsOf('pension-' + Y)});
  const ty = taxData().years[Y - 1] || {}, tn = taxData().years[Y + 1] || {};
  add({k: 'aars', ic: '🏛', lid: 'skat-' + (Y - 1), name: `Årsopgørelse ${Y - 1}`, both: true, why: 'renter, fradrag og rest-/overskat', exp: new Date(Y, 2, 16), from: new Date(Y, 2, 20), to: new Date(Y, 4, 31, 23, 59), docs: since('skat-' + (Y - 1), Y + '-03-01'), done: (ty.check || {}).aars, noRem: true});
  add({k: 'forsk', ic: '🏛', lid: 'skat-' + (Y + 1), name: `Forskudsopgørelse ${Y + 1}`, both: true, why: 'tjek renter og fradrag for næste år', exp: new Date(Y, 10, 20), from: new Date(Y, 10, 22), to: new Date(Y, 11, 31, 23, 59), docs: since('skat-' + (Y + 1), Y + '-11-01'), done: (tn.check || {}).gemt, noRem: true});
  try { insLines(remBudget()).forEach(({l}) => { const m = (S.ins.lines || {})[l.id]; if (!m || !m.renewal || !sum(l.amounts) || viaOf(l) !== 'selskab') return;
    const rd = new Date(Y, +m.renewal - 1, 1), D = 864e5;
    const need = insMissing(l.id, rd), ren = '1. ' + MONL[+m.renewal - 1];
    add({k: 'pol', ic: '📄', lid: l.id, name: l.name, prov: m.provider || '', ren, need, why: `police + betalingsoversigt · fornyes ${ren}`, rem: `Upload ${need.map(insDocName).join(' og ')} for ${l.name} (fornyes ${ren})`, low: true, exp: new Date(rd - INS_LEAD * D), from: new Date(rd - INS_LEAD * D), to: new Date(+rd + 45 * D), docs: docsOf(l.id).filter(d => String(d.date || '') >= isoD(new Date(rd - INS_BACK * D)))}); }); } catch (e){}
  { const far = new Date(9999, 0, 1); add({k: 'vurd', ic: '🏠', lid: 'ejendomsvurdering', name: 'Ny ejendomsvurdering', why: 'Claude tjekker ejendomsskatten, om I skal klage, og klagefristen', exp: far, from: far, to: far, docs: docsOf('ejendomsvurdering'), noRem: true}); }
  // Opgørelser, der viser de rigtige tal for lån og forbrug
  const cl = carLoanLine(remBudget()), util = re => (allLines(remBudget(), (l, c) => c.type === 'expense' && !l.oneOff && sum(l.amounts) > 0 && re.test(l.name.trim()))[0] || {}).l;
  if (cl) add({k: 'carl', ic: '🚗', lid: cl.id, name: `Årsoversigt ${Y - 1} for billånet`, why: 'restgæld og rente til skatten', rem: `Upload årsoversigten for ${Y - 1} for billånet (netbank eller e-Boks) – Claude læser restgæld og rente`, exp: new Date(Y, 0, 12), from: new Date(Y, 0, 15), to: new Date(Y, 3, 30, 23, 59), docs: since(cl.id, Y + '-01-01')});
  [[util(/^(fjern)?varme\b/i), 'varme', '♨', 1, 10, 4], [util(/^vand\b/i), 'vand', '💧', 8, 1, 10]].forEach(([l, n, ic, m, d, e]) => { if (l) add({k: 'util', ic, lid: l.id, name: `Årsafregning for ${n} ${Y}`, why: 'nye acontobeløb og efterbetaling eller tilbagebetaling', rem: `Upload årsafregningen for ${n} (e-Boks) – Claude tjekker acontobeløbene i budgettet`, exp: new Date(Y, m, d), from: new Date(Y, m, d), to: new Date(Y, e + 1, 0, 23, 59), docs: since(l.id, isoD(new Date(Y, m, d - 31)))}); });
  // Ønsker fra Claude (settings/papers.wish): enkelte dokumenter, der mangler for at kunne regne rigtigt
  Object.entries((S.papers || {}).wish || {}).forEach(([id, w]) => { if (!w || w.off || !w.lid || !w.name || !/^\d{4}-\d{2}-\d{2}$/.test(w.from || '') || +w.from.slice(0, 4) !== Y) return; const from = new Date(w.from + 'T00:00:00');
    add({k: 'wish', wid: id, ic: w.ic || '📎', lid: w.lid, name: w.name, both: !!w.both, why: w.why || '', rem: w.name, exp: from, from, to: w.to ? new Date(w.to + 'T23:59:00') : new Date(Y, 11, 31, 23, 59), docs: since(w.lid, w.since || w.from)}); });
  return rows.sort((a, b) => a.exp - b.exp);
}
const READ_HM = [19, 33]; // Claude tjekker for nye dokumenter hver aften kl. 19.33
function readWhen(){ const n = new Date(); return (n.getHours() * 60 + n.getMinutes() < READ_HM[0] * 60 + READ_HM[1] - 2 ? 'i aften' : 'i morgen aften') + ' kl. ' + READ_HM[0] + '.' + READ_HM[1]; }
function readReq(){ const r = (S.req || {}).readDocs, last = (S.papers || {}).lastRun; return r && (!last || r > last) ? r : null; }
function papersDue(){ const Y = new Date().getFullYear(); return papersFor(Y - 1).filter(r => r.k === 'pol').concat(papersFor(Y), papersFor(Y + 1).filter(r => r.k === 'pol')).filter(r => r.due); }
function paperStatus(r){
  if (r.k === 'vurd'){ const v = vurdInfo(), dl = vurdDeadline();
    if (r.unread) return '<span class="badge">⏳ venter på Claude</span>';
    if (v && v.verdict === 'klag' && dl) return `<span class="badge warn">⚠ klag senest ${dShort(dl)}</span>`;
    if (v && v.verdict === 'tjek') return '<span class="badge warn">⚠ tjek vurderingen</span>';
    if (v) return '<span class="badge good">✓ læst</span>';
    return '<span class="muted" style="font-size:12.5px">upload, når den kommer</span>'; }
  if (r.both && r.docs.length && r.miss.length && !r.done) return `<span class="badge warn">⚠ mangler ${esc(r.miss.join(' og '))}</span>`;
  if (r.present && r.unread) return '<span class="badge">⏳ venter på Claude</span>';
  if (r.present) return `<span class="badge good">✓ ${r.docs.length ? 'læst' : 'tjekket'}</span>`;
  if (r.need && r.need.length && r.need.length < INS_DOCS.length) return `<span class="badge${r.due ? ' warn' : ''}">${r.due ? '⚠ ' : ''}mangler ${esc(r.need.map(insDocName).join(' og '))}</span>`;
  if (r.due) return '<span class="badge warn">⚠ upload</span>';
  if (r.missed) return '<span class="muted" style="font-size:12.5px">ikke uploadet</span>';
  return `<span class="muted" style="font-size:12.5px">kommer ca. ${dShort(r.exp)}</span>`;
}
function paperRow(r){
  const pt = r.k === 'prop' ? ((S.papers || {}).propTax || {})[r.lid.slice(-4)] : null;
  const det = pt && (pt.note || pt.total) ? `<div style="font-size:12.5px;margin-top:2px">${pt.total ? '<b>' + kr(+pt.total) + '/år</b> ' : ''}${esc(pt.note || '')}</div>` : r.k === 'pens' && r.read && (S.papers || {}).pension ? '<div style="font-size:12.5px;margin-top:2px">Se Forsikringer → Pension og dækninger</div>' : r.k === 'vurd' && vurdInfo() ? vurdDet(vurdInfo()) : '';
  // Knappen vises altid, når noget mangler – også før dokumentet er 'på tid' (datoen styrer kun påmindelsen)
  const up = S.assets && r.need ? (r.need.length ? `<span style="display:flex;gap:6px;flex-wrap:wrap">${r.need.map(k => upBtn(r.lid, '', !!r.due, 'Upload ' + insDocName(k), k)).join('')}</span>` : '') : S.assets && r.k === 'vurd' ? upBtn(r.lid, '', false, 'Upload') : S.assets && !r.present ? (r.both ? `<span style="display:flex;gap:6px;flex-wrap:wrap">${r.miss.map(p => upBtn(r.lid, p, r.due, 'Upload ' + p)).join('')}</span>` : upBtn(r.lid, '', r.due, 'Upload')) : '';
  return `<div class="paprow" id="pap-${esc(r.wid ? 'w-' + r.wid : r.lid)}"><span aria-hidden="true">${r.ic}</span><span class="pn"><b>${esc(r.name)}</b>${r.both ? ' <span class="badge" title="I har hver jeres – upload én for hver">👥 for jer begge</span>' : ''}<span class="muted" style="font-size:12.5px"> · ${esc(r.why)}${r.docs.length ? ' · ' + r.docs.length + ' fil' + (r.docs.length > 1 ? 'er' : '') : ''}</span>${det}</span><span class="ps">${paperStatus(r)}</span>${up}</div>`;
}
function papersCard(){
  const Y = new Date().getFullYear(), rows = papersFor(Y), main = rows.filter(r => r.k !== 'pol'), pol = rows.filter(r => r.k === 'pol');
  const due = papersDue(), unread = rows.filter(r => r.unread).length + ((S.docs.lines || {}).andet || []).filter(d => String(d.id).startsWith('gh:') && !docRead('andet', d)).length, polDue = pol.filter(r => r.due).length;
  return `<div class="card" id="paperCard" ${!due.length && !unread && !readReq() ? 'data-done="1"' : ''}><h2>Dokumenter ${Y} ${unread && !due.length ? `<span class="badge stb">⏳ ${unread} venter på Claude</span>` : stBadge(due.length, 'skal uploades', 'Alt på plads')}</h2>
    <p class="muted" style="margin:0 0 6px;font-size:13px">Papirer, der kommer hvert år, og dokumenter, Claude mangler lige nu. I får besked på huskelisten, når det er tid. Upload dem her, så læser Claude dem og lægger tallene de rigtige steder (skat, realkredit, forsikringer) – I godkender ændringer i budgettet.</p>
    ${main.map(paperRow).join('')}
    ${pol.length ? `<details class="fold" ${polDue ? 'open' : ''} style="margin-top:6px"><summary>Forsikringer ved fornyelse (${pol.length})${polDue ? ` <span class="badge warn">${polDue} skal uploades</span>` : ''}</summary>${pol.map(paperRow).join('')}</details>` : ''}
    ${!S.assets ? '<p class="muted" style="font-size:12.5px;margin:8px 0 0">Slå GitHub-synk til for at uploade, så Claude kan læse dokumenterne.</p>' : ''}
    <div style="margin-top:10px">${docsHtml('andet')}</div>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">${readReq() ? `<span class="badge">⏳ Bestilt – Claude læser ${readWhen()}</span>` : `<button class="btn small${unread ? ' primary' : ''}" data-act="readNow">📖 Læs mine dokumenter</button><span class="muted" style="font-size:12.5px">${unread ? 'Nye dokumenter læses ' + readWhen() + ' – også uden tryk.' : 'Claude tjekker hver aften kl. 19.33 for nye dokumenter.'}</span>`}${(S.papers || {}).lastRun ? `<span class="muted" style="font-size:12px;flex-basis:100%">Sidst læst ${esc(dkDate(String(S.papers.lastRun).slice(0, 10)))}</span>` : ''}</div></div>`;
}

/* ---------- PENSION ---------- */
function pensionCard(){
  const Y = new Date().getFullYear(), p = (S.papers || {}).pension, k = 'pension-' + Y;
  return `<div class="card" id="penCard"><h2>Pension og dækninger ${p && p.date ? `<span class="hint">gennemgået ${esc(dkDate(p.date))}</span>` : ''}</h2>
    <p class="muted" style="margin:0 0 8px;font-size:13px">En gang om året: Log ind på <a href="https://www.pensionsinfo.dk" target="_blank" rel="noopener">pensionsinfo.dk</a> med MitID – for jer begge – og hent oversigten som PDF. Upload den her, så gennemgår Claude opsparing og dækninger (tab af erhvervsevne, kritisk sygdom, død og sundhedsordning) og om de overlapper jeres andre forsikringer.</p>
    ${p && p.text ? `<div class="box" style="margin-bottom:8px"><div class="ai">${md(p.text)}</div>${p.src ? `<p class="muted" style="font-size:12px;margin:6px 0 0">Kilde: ${esc(p.src)}</p>` : ''}</div>` : ''}
    ${docsHtml(k)}</div>`;
}

/* ---------- FORMUE OVER TID ---------- */
function wealthSnaps(){ return Object.entries((S.wealth || {}).snaps || {}).filter(([k]) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort((a, b) => a[0].localeCompare(b[0]))
  .map(([date, s2]) => { const A = sum(Object.values(s2.a || {}).map(v => +v || 0)), D = sum(Object.values(s2.d || {}).map(v => +v || 0)); return {date, s: s2, A, D, net: A - D}; }); }
function wealthAuto(){ // kendte tal fra andre steder i appen
  const a = {}, d = {}, ef = efsData(); if (ef.balance != null) a['Efterskoleopsparing'] = +ef.balance;
  const pe = (S.papers || {}).pension; if (pe && +pe.total) a['Pension (PensionsInfo)'] = +pe.total;
  mortgageLines(remBudget()).forEach(({l}) => { const m = ((S.loans || {}).lines || {})[l.id]; if (m && +m.rest) d[l.name] = +m.rest; });
  return {a, d}; }
function wealthCard(){
  const sn = wealthSnaps(), last = sn[sn.length - 1], prev = sn[sn.length - 2];
  const head = `<h2 style="display:flex;gap:8px;align-items:center"><span style="flex:1">Formue over tid</span><button class="btn small ${last ? 'ghost' : 'primary'}" data-act="wealthEdit">${last ? '+ Ny status' : 'Lav første status'}</button></h2>`;
  if (!last) return `<div class="card" id="wealthCard">${head}<p style="margin:0;font-size:13.5px">Skriv en gang om året (fx pr. 1. januar), hvad I ejer, og hvad I skylder – så ser I, om formuen vokser. Restgæld og pension hentes fra årsoversigten og PensionsInfo, når Claude har læst dem.</p></div>`;
  const ch = prev ? last.net - prev.net : null, show = sn.slice(-10), mx = Math.max(1, ...show.map(x => Math.abs(x.net)));
  const cols = show.length > 1 ? `<div class="grcols" style="height:150px" role="img" aria-label="Nettoformue pr. status">${show.map(x => `<div class="grcol" style="cursor:default" data-tip="<b>${esc(dkDate(x.date))}</b><br>Aktiver: ${kr(x.A)}<br>Gæld: ${kr(x.D)}<br>Nettoformue: ${kr(x.net)}"><span class="v">${(x.net / 1000).toFixed(0)}K</span><i style="height:${(Math.abs(x.net) / mx * 100).toFixed(1)}%;background:${x.net < 0 ? 'var(--crit)' : 'var(--s1)'};border-radius:4px 4px 0 0"></i></div>`).join('')}</div><div class="grlab">${show.map(x => `<span>${MONL[+x.date.slice(5, 7) - 1].slice(0, 3)} ${x.date.slice(2, 4)}</span>`).join('')}</div>` : '';
  const list = (o) => Object.entries(o || {}).filter(([, v]) => +v).map(([n, v]) => `<div class="hbar" style="grid-template-columns:1fr auto"><span class="lb">${esc(n)}</span><span class="vl">${kr(+v)}</span></div>`).join('') || '<p class="muted" style="margin:0">–</p>';
  return `<div class="card" id="wealthCard">${head}
    <div class="tiles t3">${tile('Nettoformue', `<span class="${last.net < 0 ? 'st-crit' : ''}">${kr(last.net)}</span>`, ch == null ? 'pr. ' + dkDate(last.date) : `${ch >= 0 ? '+' : ''}${kr(ch)} siden ${dkDate(prev.date)}`)}${tile('Det I ejer', kr(last.A), 'pr. ' + dkDate(last.date))}${tile('Gæld', kr(last.D), last.A ? Math.round(last.D / last.A * 100) + ' % af det I ejer' : '')}</div>
    ${cols}
    <details class="fold" style="margin-top:10px"><summary>Status ${esc(dkDate(last.date))}</summary><div class="grid2" style="margin-top:8px"><div><h3 style="font-size:14px;margin:0 0 4px">Det I ejer</h3>${list(last.s.a)}</div><div><h3 style="font-size:14px;margin:0 0 4px">Gæld</h3>${list(last.s.d)}</div></div></details></div>`;
}
function wealthModal(){
  const sn = wealthSnaps(), last = sn[sn.length - 1], au = wealthAuto(), b = remBudget();
  const defA = ['Bolig (anslået handelsværdi)', 'Opsparing', 'Aktionæropsparing', 'Ferieopsparing', 'Efterskoleopsparing', 'Pension (PensionsInfo)', 'Biler (anslået værdi)'];
  const defD = mortgageLines(b).map(x => x.l.name).concat(allLines(b, (l, c) => c.type === 'loan' && !l.oneOff && sum(l.amounts) > 0).map(x => x.l.name).filter(n => !mortgageLines(b).some(m => m.l.name === n)));
  const mk = (base, auto, defs) => { const o = Object.assign({}, last ? base : {}); defs.forEach(n => { if (!(n in o)) o[n] = ''; }); Object.entries(auto).forEach(([n, v]) => { o[n] = v; }); return Object.entries(o); };
  const A = mk(last ? last.s.a : {}, au.a, last ? [] : defA), D = mk(last ? last.s.d : {}, au.d, last ? [] : defD);
  const row = (side, n, v) => `<div class="wrow" data-side="${side}" style="display:grid;grid-template-columns:1fr 130px 34px;gap:6px;margin-bottom:6px"><input class="inp" data-k="n" value="${esc(n)}" aria-label="Navn"><input class="inp num" data-k="v" inputmode="decimal" placeholder="0" value="${v !== '' && v != null ? fmt(+v) : ''}" aria-label="Beløb"><button class="btn ghost small" data-act="wDel" aria-label="Fjern">✕</button></div>`;
  openModal(`<h2>Formue – ny status</h2><p class="muted" style="margin:0 0 10px">Skriv saldoer og anslåede værdier på datoen. Tal fra årsoversigten, PensionsInfo og efterskoleplanen er udfyldt, når de findes.</p>
    <label class="field" style="max-width:220px">Dato<input class="inp" type="date" id="wDate" value="${todayStr()}"></label>
    <h4 style="margin:12px 0 6px">Det I ejer</h4><div id="wA">${A.map(([n, v]) => row('a', n, v)).join('')}</div><button class="btn small ghost" data-act="wAdd" data-side="a">+ Tilføj</button>
    <h4 style="margin:12px 0 6px">Gæld</h4><div id="wD">${D.map(([n, v]) => row('d', n, v)).join('')}</div><button class="btn small ghost" data-act="wAdd" data-side="d">+ Tilføj</button>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="wSave">Gem</button></div>`, sheet => {
    MODAL_ACTS = {
      wAdd(t){ const box = sheet.querySelector(t.dataset.side === 'a' ? '#wA' : '#wD'); box.insertAdjacentHTML('beforeend', row(t.dataset.side, '', '')); box.lastElementChild.querySelector('input').focus(); },
      wDel(t){ t.closest('.wrow').remove(); },
      wSave(){ const dt = sheet.querySelector('#wDate').value; if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)){ toast('Vælg en dato'); return; }
        const snap = {a: {}, d: {}}; sheet.querySelectorAll('.wrow').forEach(r => { const n = r.querySelector('[data-k="n"]').value.trim(), v = parseNum(r.querySelector('[data-k="v"]').value); if (n && v) snap[r.dataset.side][n] = v; });
        if (!Object.keys(snap.a).length && !Object.keys(snap.d).length){ toast('Skriv mindst ét beløb'); return; }
        S.wealth = {snaps: Object.assign({}, (S.wealth || {}).snaps, {[dt]: snap})}; saveWealth(); closeModal(); render(); toast('Status gemt'); } };
  }, true);
}
/* ---------- REALKREDIT-TJEK ---------- */
const LOAN_KINDS = ['Fast rente', 'Variabel rente (F1–F5)', 'Kort rente (F-kort, Cibor/Cita)', 'Rentetilpasning med loft'];
function mortgageLines(b){ return b ? allLines(b, (l, c) => /realkredit|totalkredit|nykredit|bolig\s?lån/i.test(l.name) && !l.oneOff && sum(l.amounts) > 0) : []; }
function loanState(){ const ck = (S.loans || {}).check || {}, b = remBudget(), L = mortgageLines(b), miss = L.filter(({l}) => { const m = ((S.loans || {}).lines || {})[l.id] || {}; return !m.kind || !m.kupon || !m.rest; });
  return {ck, L, miss, act: ck.verdict === 'overvej' && !(ck.seen === ck.date)}; }
// Årsoversigten fra realkreditinstituttet kommer omkring 10. januar – påmind fra 10/1 til 30/4, til en ny er vedhæftet et lån.
function loanDocDue(){ const now = new Date(), y = now.getFullYear(); if (now < new Date(y, 0, 10) || now > new Date(y, 3, 30, 23, 59)) return null;
  const L = mortgageLines(remBudget()); if (!L.length) return null;
  const has = L.some(({l}) => ((S.docs.lines || {})[l.id] || []).some(d => String(d.date || '') >= y + '-01-01'));
  return has ? null : {y, prev: y - 1, l: L[0].l}; }
// Afdragsfrihed der udløber: ny aftale med banken i god tid (fra 12 mdr. før).
function ioEnds(){ const ml = (S.loans || {}).lines || {}, out = [];
  Object.keys(ml).forEach(id => { const m = ml[id] || {}; if (!/^\d{4}-\d{2}-\d{2}$/.test(m.afdragsfriTil || '')) return;
    const parts = (m.parts || []).filter(p => p.afdragsfri).map(p => p.name).join(' og ');
    out.push({id, til: m.afdragsfriTil, parts, from: addMonthsStr(m.afdragsfriTil, -12)}); });
  return out; }
function loanCard(){
  const st = loanState(); if (!st.L.length) return '';
  const ck = st.ck, ml = (S.loans || {}).lines || {};
  const badge = ck.verdict === 'overvej' ? '<span class="badge warn stb">⚠ Overvej omlægning</span>' : ck.verdict === 'hold' ? stBadge(0, '', 'Ingen grund til at omlægge') : st.miss.length ? '<span class="badge warn stb">⚠ oplysninger mangler</span>' : '';
  const rows = st.L.map(({l}) => { const m = ml[l.id] || {};
    const det = [m.kind, m.kupon && 'kupon ' + String(m.kupon).replace('.', ',') + ' %', m.rest && 'restgæld ' + kr(+m.rest), m.end && 'udløb ' + m.end, m.bidrag && 'bidrag ' + String(m.bidrag).replace('.', ',') + ' %', m.afdragsfriTil ? 'afdragsfrihed' + ((m.parts || []).some(p => p.afdragsfri) ? ' på ' + (m.parts || []).filter(p => p.afdragsfri).map(p => p.name).join(' og ') : '') + ' udløber ' + dkDate(m.afdragsfriTil) + ' – ny aftale med banken før' : m.afdrag === 'nej' ? 'afdragsfrit' : '', m.kurs && 'kurs ' + String(m.kurs).replace('.', ',')].filter(Boolean).join(' · ');
    return `<div class="idea" style="padding:9px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:200px"><b>${esc(l.name)}</b><div class="muted" style="font-size:12.5px">${det ? esc(det) : 'Lånetype, kuponrente og restgæld mangler'}${m.src ? ' · ' + esc(m.src) : ''}</div></span><button class="btn small ${det ? 'ghost' : 'primary'}" data-act="loanEdit" data-l="${l.id}">${det ? 'Ret' : 'Udfyld'}</button></div>
      <details class="fold" style="margin:0 0 6px"><summary style="font-size:13px">Årsoversigt og lånedokumenter${loanDocDue() ? ` <span class="badge warn">årsoversigt for ${loanDocDue().prev} mangler</span>` : ''}${((S.docs.lines || {})[l.id] || []).length ? ' (' + ((S.docs.lines || {})[l.id] || []).length + ')' : ''}</summary>${docsHtml(l.id)}</details>`; }).join('');
  return `<div class="card" id="loanCard"><h2>Realkredit-tjek ${badge}</h2>
    <p class="muted" style="margin:0 0 6px;font-size:13px">Claude sammenligner den 16. hver måned jeres lån med de aktuelle renter og kurser og giver besked, hvis det kan betale sig at lægge om.</p>
    ${rows}
    ${ck.date ? `<div class="box" style="margin-top:8px"><h4 style="margin:0 0 4px">Seneste tjek ${esc(dkDate(ck.date))}</h4><div class="ai">${md(ck.text || '')}</div>${ck.verdict === 'overvej' && ck.seen !== ck.date ? `<button class="btn small" data-act="loanSeen" style="margin-top:6px">Set – jeg kontakter banken</button>` : ''}</div>` : `<p class="muted" style="font-size:13px;margin:8px 0 0">Første tjek kommer den 16. ${st.miss.length ? '– udfyld lånets oplysninger eller upload årsoversigten fra Totalkredit/banken, så Claude kan regne på det.' : ''}</p>`}
    <details class="fold" style="margin-top:8px"><summary>Sådan vurderes en omlægning</summary><ul style="margin:6px 0 0;padding-left:20px;font-size:13.5px;color:var(--ink-2)">
      <li><b>Ned i rente:</b> Kan typisk betale sig, når et nyt fastforrentet lån har ca. 1 procentpoint lavere kuponrente – mindre ved stor restgæld og lang løbetid. Omkostninger er ofte 10.000–20.000 kr.</li>
      <li><b>Op i rente:</b> Når renterne stiger, falder kursen på et fastforrentet lån. Under ca. kurs 90 kan man købe lånet tilbage billigt og nedbringe gælden – men ydelsen stiger.</li>
      <li><b>Variabel rente:</b> Tjek næste rentetilpasning og om et fastforrentet lån giver mere ro i budgettet.</li>
      <li>Få altid et konkret regnestykke fra banken (fx “omlægningsberegning”), før I beslutter noget.</li></ul></details></div>`;
}
function loanModal(id){
  const hit = findLineIn(remBudget() || B(), id); if (!hit) return; const m = ((S.loans || {}).lines || {})[id] || {};
  openModal(`<h2>${esc(hit.l.name)}</h2><p class="muted" style="margin:0 0 12px">Står i lånets årsoversigt eller i netbanken under lånet.</p>
    <div class="row2"><label class="field">Lånetype<select class="inp" id="lnK"><option value="">–</option>${LOAN_KINDS.map(k => `<option ${m.kind === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
    <label class="field">Kuponrente (%)<input class="inp num" id="lnC" inputmode="decimal" value="${esc(m.kupon ? String(m.kupon).replace('.', ',') : '')}" placeholder="fx 4"></label></div>
    <div class="row2" style="margin-top:8px"><label class="field">Restgæld (kr)<input class="inp num" id="lnR" inputmode="decimal" value="${m.rest ? fmt(m.rest) : ''}"></label>
    <label class="field">Udløbsår<input class="inp num" id="lnE" inputmode="numeric" value="${esc(m.end || '')}" placeholder="fx 2053"></label></div>
    <div class="row2" style="margin-top:8px"><label class="field">Bidragssats (%)<input class="inp num" id="lnB" inputmode="decimal" value="${esc(m.bidrag ? String(m.bidrag).replace('.', ',') : '')}"></label>
    <label class="field">Afdrag<select class="inp" id="lnA"><option value="ja" ${m.afdrag !== 'nej' ? 'selected' : ''}>Med afdrag</option><option value="nej" ${m.afdrag === 'nej' ? 'selected' : ''}>Afdragsfrit</option></select></label></div>
    <label class="field" style="margin-top:8px">Afdragsfrihed udløber (valgfri)<input class="inp" type="date" id="lnIo" value="${esc(m.afdragsfriTil || '')}"></label>
    <label class="field" style="margin-top:8px">Fondskode / obligationsserie (valgfri)<input class="inp" id="lnS" value="${esc(m.serie || '')}" placeholder="fx DK0009..."></label>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="lnGo">Gem</button></div>`, () => {
    MODAL_ACTS = { lnGo(){ const v = id2 => $(id2).value.trim(), num = x => x === '' ? null : parseNum(x);
      const nd = Object.assign({}, m, {kind: v('#lnK'), kupon: num(v('#lnC')), rest: num(v('#lnR')), end: v('#lnE'), bidrag: num(v('#lnB')), afdrag: v('#lnA'), afdragsfriTil: v('#lnIo'), serie: v('#lnS'), src: 'indtastet', date: todayStr()});
      S.loans = Object.assign({lines: {}}, S.loans); S.loans.lines = Object.assign({}, S.loans.lines, {[id]: nd}); saveLoans(); closeModal(); render(); toast('Gemt'); } };
  });
}
/* ---------- OPLÆG TIL BANKMØDE ---------- */
// Samler det appen ved om lån, kassekredit og opsparing til en dagsorden med spørgsmål. Bankforsikringer er obligatoriske ved lånene og tages ikke op.
const pctS = v => String(Math.round(+v * 100) / 100).replace('.', ',') + ' %';
function annuityMo(rest, kupon, years){ const r = kupon / 100 / 12, n = Math.max(1, Math.round(years * 12)); return r ? rest * r / (1 - Math.pow(1 + r, -n)) : rest / n; }
function bankBrief(){
  const Y = new Date().getFullYear(), today = todayStr(), topics = [], why = [];
  const ml = (S.loans || {}).lines || {}, ck = (S.loans || {}).check || {}, fast = ck.rates && +ck.rates.fast30_rente || null;
  const bNow = S.years[String(Y)] || B(), bNext = S.years[String(Y + 1)];
  /* 1. Afdragsfrihed der udløber */
  Object.keys(ml).forEach(id => { const m = ml[id] || {}; if (!/^\d{4}-\d{2}-\d{2}$/.test(m.afdragsfriTil || '')) return;
    const endY = +m.afdragsfriTil.slice(0, 4), parts = (m.parts || []).filter(x => x.afdragsfri), monthsLeft = (endY - Y) * 12 + (12 - new Date().getMonth());
    const facts = [`Afdragsfriheden${parts.length ? ' på ' + parts.map(x => x.name).join(' og ') : ''} udløber <b>${dkDate(m.afdragsfriTil)}</b>.`], ask = [];
    let extra = 0; parts.forEach(x => { const rest = +x.rest || +x.hovedstol || 0, k = +x.kupon, yrs = (+x.udlob || 0) - endY; if (!rest || !k || yrs <= 0) return;
      const io = rest * k / 100 / 12, an = annuityMo(rest, k, yrs); extra += an - io;
      facts.push(`${esc(x.name)}: restgæld ca. ${kr(rest)} til ${pctS(k)} med udløb ${esc(x.udlob)}. Rente nu ca. ${kr(io)}/md. Med afdrag fra ${endY + 1} bliver ydelsen ca. <b>${kr(an)}/md</b> (før skat og uden bidrag).`); });
    if (extra) facts.push(`Det er ca. <b>${kr(extra)} mere om måneden</b> – ${kr(extra * 12)} om året. Afdrag giver ikke rentefradrag.`);
    ask.push(`Kan vi få en ny afdragsfri periode${parts.length ? ' på ' + parts.map(x => x.name).join(' og ') : ''}, og hvad kræver det (belåningsgrad, vurdering af huset, kreditvurdering)?`,
      'Ændrer bidragssatsen sig, hvis vi fortsætter afdragsfrit – og hvad koster det samlet set?',
      `Hvad bliver ydelsen præcist, hvis afdragene starter i ${endY + 1}? Hvilke muligheder er der for at gøre stigningen mindre?`,
      'Hvornår skal en ny aftale senest være på plads, og hvad koster det at lave den?');
    topics.push({id: 'io', title: 'Realkredit: afdragsfriheden udløber', facts, ask});
    if (monthsLeft <= 24) why.push(`afdragsfriheden udløber ${dkDate(m.afdragsfriTil)}`); });
  /* 2. Omlægning – lån med høj kupon i forhold til markedet, eller Claudes tjek siger "overvej" */
  Object.keys(ml).forEach(id => { const m = ml[id] || {}; const hi = (m.parts || []).filter(x => fast && +x.kupon - fast >= 0.4);
    if (!hi.length && ck.verdict !== 'overvej') return;
    const facts = hi.map(x => `${esc(x.name)}: ${pctS(x.kupon)}, restgæld ca. ${kr(+x.rest || 0)}${x.kurs ? `, kurs ${String(x.kurs).replace('.', ',')}` : ''}.`);
    if (fast) facts.push(`Nye 30-årige fastforrentede lån koster ca. ${pctS(fast)}${ck.date ? ` (Claudes tjek ${dkDate(ck.date)})` : ''}.`);
    topics.push({id: 'omlaeg', title: 'Realkredit: kan det betale sig at lægge om?', facts,
      ask: ['Vil I lave en omlægningsberegning med omkostninger, kurstab og ydelse før og efter?', 'Ved hvilken rente kan det betale sig for os at lægge om?', 'Kan I give besked, når det bliver aktuelt (renteovervågning)?']});
    if (ck.verdict === 'overvej') why.push('Claudes realkredit-tjek foreslår at undersøge en omlægning'); });
  /* 3. Kassekredit */
  const cr = creditAmt();
  if (cr){ const rate = creditRate(), facts = [`Ramme ${kr(cr)}${rate != null ? ` til ${pctS(rate)}` : ''}.`];
    let heavy = false;
    [bNow, bNext].filter(Boolean).forEach(b => { const c = calc(b), neg = c.end.filter(v => v < 0).length, ip = creditInterestPlan(b), cost = ip ? ip.tot : creditCost(c);
      facts.push(`${esc(b.year)}: ${neg ? `i minus ${neg} måned${neg > 1 ? 'er' : ''}, laveste saldo ${kr(c.min)} i ${MONL[c.minM]}` : 'ikke i minus'}${cost ? `, renter ca. ${kr(cost)}` : ''}.`);
      if (neg >= 4 || c.min < -cr * 0.6) heavy = true; });
    topics.push({id: 'kk', title: 'Kassekredit', facts, ask: [rate != null && rate >= 8 ? `Kan renten sættes ned fra ${pctS(rate)}?` : 'Hvad er renten, og kan den sættes ned?', 'Hvad koster det, hvis vi kommer over rammen (tillæg ved overtræk)?', 'Er der gebyr for rammen – og passer størrelsen til, hvordan vi bruger den?']});
    if (heavy) why.push('kassekreditten bruges meget'); }
  /* 4. Øvrige lån */
  const lb = bNext || bNow, free = taxData().noInterest || {}, allLoans = lb ? allLines(lb, (l, c) => c.type === 'loan' && sum(l.amounts) > 0) : [];
  const loans = allLoans.filter(({l}) => !free[l.id]), freeL = allLoans.filter(({l}) => free[l.id]);
  const loanBtns = `<div class="muted" style="font-size:12.5px;margin-top:6px">${loans.map(({l}) => `<button class="btn small ghost" data-act="taxFree" data-l="${esc(l.id)}" data-v="1">Markér ${esc(l.name)} som rentefrit</button>`).join(' ')}${freeL.length ? `${loans.length ? '<br>' : ''}Rentefri lån er ikke med: ${freeL.map(({l}) => `${esc(l.name)} <button class="btn small ghost" data-act="taxFree" data-l="${esc(l.id)}" data-v="0">Fortryd</button>`).join(', ')}` : ''}</div>`;
  if (loans.length) topics.push({id: 'laan', extra: loanBtns, title: 'Øvrige lån', facts: loans.map(({l}) => `${esc(l.name)} – ${kr(sum(l.amounts))} i ${esc(lb.year)}${l.endDate ? `, sidste betaling ${esc(fmtYMs(l.endDate))}` : ''}.`),
    ask: ['Hvad er restgælden, og hvad koster det at indfri før tid?', 'Kan det betale sig at indfri med opsparing, eller er der en billigere måde at finansiere lånene på?']});
  /* 5. Opsparing */
  const sv = lb ? allLines(lb, (l, c) => c.type === 'savings' && sum(l.amounts) > 0) : [];
  if (sv.length) topics.push({id: 'opsp', title: 'Opsparing og indlånsrente', facts: [`Der overføres ${kr(sv.reduce((t, {l}) => t + sum(l.amounts), 0))} til opsparing i ${esc(lb.year)}: ${sv.map(({l}) => esc(l.name.replace(/^overført til /i, ''))).join(', ')}.`],
    ask: ['Hvilken rente får vi på opsparingskontiene – og findes der en bedre konto til buffer, ferie og efterskole?', 'Kan en del bindes til højere rente uden at gå ud over det, vi skal bruge i år?']});
  /* 6. Børneopsparing – kun som mulighed */
  const kids = kidSaveRows().filter(r => r.has && (r.s.rate == null || r.s.rate === ''));
  if (kids.length) topics.push({id: 'ks', title: 'Børneopsparing (hvis I vil)', facts: kids.map(r => `${esc(r.k.name)}: saldo ${kr(+r.s.bal || 0)}.`), ask: ['Hvad er renten på børneopsparingerne, og hvilke bindingsmuligheder er der?']});
  const met = (S.hh || {}).bankMeet || '', recent = met && addMonthsStr(met, 12) > today;
  return {topics, why, met, recent, due: why.length > 0 && !recent};
}
function fmtYMs(s){ const p = ymParse(s); return p ? MONL[p.m] + ' ' + p.y : String(s); }
function bankBriefText(bb){
  const strip = h => String(h).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  return 'Oplæg til møde med banken\n' + bb.topics.map((t, i) => `\n${i + 1}. ${t.title}\n` + t.facts.map(f => '- ' + strip(f)).join('\n') + '\nSpørgsmål:\n' + t.ask.map(a => '- ' + strip(a)).join('\n')).join('\n') +
    '\n\nHav med: seneste årsoversigt fra realkreditinstituttet, budget for næste år og seneste årsopgørelse fra SKAT.\n';
}
function bankCard(){
  const bb = bankBrief(); if (!bb.topics.length) return '';
  const notes = (S.hh || {}).bankNotes || '';
  return `<div class="card" id="bankCard"><h2>Oplæg til bankmøde ${bb.due ? '<span class="badge warn stb">godt tidspunkt nu</span>' : bb.met ? `<span class="hint">sidste møde ${esc(dkDate(bb.met))}</span>` : ''}</h2>
    <p class="muted" style="margin:0 0 6px;font-size:13px">${bb.due ? 'Det giver mening at tale med banken nu: ' + esc(bb.why.join(', ')) + '.' : 'Dagsorden og spørgsmål ud fra det, appen ved om jeres lån, kassekredit og opsparing. Appen siger til, når det er et godt tidspunkt at booke et møde.'} Bankforsikringerne hører til lånene og er ikke med.</p>
    <details class="fold" id="bankFold"${bb.due ? ' open' : ''}><summary>Se oplægget (${bb.topics.length} punkter)</summary>
    ${bb.topics.map((t, i) => `<div class="box" style="margin-top:8px"><h4 style="margin:0 0 4px">${i + 1}. ${esc(t.title)}</h4><ul style="margin:0 0 6px;padding-left:20px;font-size:13.5px">${t.facts.map(f => `<li>${f}</li>`).join('')}</ul>
      <div class="muted" style="font-size:12.5px;margin:0 0 2px">Spørg banken:</div><ul style="margin:0;padding-left:20px;font-size:13.5px">${t.ask.map(a => `<li>${esc(a)}</li>`).join('')}</ul>${t.extra || ''}</div>`).join('')}
    <p class="muted" style="font-size:12.5px;margin:8px 0 0">Hav med: seneste årsoversigt fra realkreditinstituttet, budget for næste år og seneste årsopgørelse fra SKAT. Tallene er appens skøn – bed banken om præcise beregninger.</p>
    <label class="field" style="margin-top:10px">Noter fra mødet<textarea class="inp" id="bankNotes" rows="3" placeholder="Hvad aftalte I?">${esc(notes)}</textarea></label>
    <div class="inline" style="margin-top:8px"><button class="btn small" data-act="bankCopy">Kopiér oplægget</button><button class="btn small ghost" data-act="bankMet">Mødet er holdt</button></div></details></div>`;
}
/* ---------- Bilerne: pris pr. md/km, syn, billån ---------- */
const nrm = s => String(s || '').toLowerCase().replace(/[^a-z0-9æøå]/g, '');
function carList(){
  const hh = S.hh || {};
  return ['car1', 'car2'].map((k, i) => { const nm = String(hh[k] || '').trim(); if (!nm) return null;
    const base = nm.replace(/\(.*$/, '').trim(), rm = nm.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/), reg = rm ? new Date(+rm[3], +rm[2] - 1, +rm[1]) : null;
    const ev = /\bkW\b/.test(base) && !/\bHK\b/i.test(base) || /\b(id\.\d|tesla|e-tron|ioniq|enyaq|elbil|ev)\b/i.test(base);
    const toks = base.replace(/\b\d+[,.]\d+\b/g, ' ').replace(/\b\d+\s*(kw|hk)\b/gi, ' ').split(/\s+/).map(nrm).filter(t => t.length >= 3 && !['volkswagen', 'kw', 'hk'].includes(t));
    const short = base.split(/\s+/).filter(w => !/^(vw|volkswagen)$/i.test(w)).slice(0, 2).join(' ').replace(/\s+\d+[,.]\d+$/, '');
    return {k, i, name: base, short: short || base, reg, ev, km: parseNum(hh[k + 'km']) || 0, toks}; }).filter(Boolean);
}
function carLines(b){
  const cars = carList(); if (!cars.length) return null;
  const out = cars.map(c => Object.assign({lines: [], tot: 0, loan: 0}, c));
  allLines(b, (l, c) => c.type !== 'income' && c.type !== 'savings' && !l.oneOff).forEach(({l, c}) => { const t = sum(l.amounts); if (!t) return;
    const n = nrm(l.name); let car = out.find(x => x.toks.some(tk => n.includes(tk)));
    if (!car && /clever|opladning|ladeboks|ladebox|eltilbil|elbil/.test(n)) car = out.find(x => x.ev);
    if (!car && /benzin|diesel|brændstof|braendstof/.test(n)) car = out.filter(x => !x.ev).length === 1 ? out.find(x => !x.ev) : null;
    if (!car && /^(bil|auto)/.test(n) && out.length === 1) car = out[0];
    if (!car) return; const isLoan = c.type === 'loan'; car.lines.push({l, t, isLoan}); car.tot += t; if (isLoan) car.loan += t; });
  return out;
}
function nextSyn(reg, from = new Date()){
  if (!reg) return null; const d = new Date(reg.getFullYear() + 4, reg.getMonth(), reg.getDate());
  const t0 = new Date(from); t0.setHours(0, 0, 0, 0); while (d < t0) d.setFullYear(d.getFullYear() + 2); return d;
}
function carLoanLine(b){ return allLines(b, (l, c) => c.type === 'loan' && !l.oneOff && sum(l.amounts) > 0 && /bil|auto/i.test(l.name)).map(x => x.l)[0] || null; }
function carLoanInfo(b){
  const l = carLoanLine(b); if (!l) return null; const m = ((S.loans || {}).lines || {})[l.id] || {};
  const rm = l.name.match(/(\d+(?:[,.]\d+)?)\s*%/), rate = m.kupon != null && m.kupon !== '' ? +m.kupon : rm ? parseFloat(rm[1].replace(',', '.')) : null;
  const nz = l.amounts.map(v => +v || 0).filter(v => v), pay = +m.pay || (nz.length ? Math.round(sum(nz) / nz.length) : 0);
  return {l, rate, pay, rest: m.rest != null && m.rest !== '' ? +m.rest : null, asOf: m.date || null, m};
}
// Måned-for-måned: hvor mange ydelser og hvor meget rente er der tilbage
function loanRun(rest, ratePct, pay){
  const r = ratePct / 1200; let P = rest, n = 0, int = 0;
  while (P > 0.5 && n < 600){ const i = P * r; if (pay <= i) return null; int += i; P = P + i - pay; n++; if (P < 0){ P = 0; } }
  return n >= 600 ? null : {n, int};
}
const DEDUCT = 0.33; // ca. værdi af rentefradrag
function addMonths(d, n){ return new Date(d.getFullYear(), d.getMonth() + n, 1); }
function carCard(){
  const b = remBudget(); const cars = carLines(b); if (!cars || !cars.length) return '';
  const now = new Date(), Y = now.getFullYear();
  const rows = cars.map(c => { const mo = c.tot / 12, run = mo - c.loan / 12, perKm = c.km ? (c.tot - c.loan) / c.km : null, syn = nextSyn(c.reg), age = c.reg ? Math.floor((now - c.reg) / (365.25 * 864e5)) : null;
    return `<div class="carrow"><div class="cn"><b>${esc(c.short)}</b>${age != null ? ` <span class="muted" style="font-size:12.5px">· ${age} år</span>` : ''}${c.km ? ` <span class="muted" style="font-size:12.5px">· ${fmt(c.km)} km/år</span>` : ''}</div>
      <div class="cs"><span><b>${kr(mo)}</b>/md</span>${perKm ? `<span><b>${String(perKm.toFixed(2)).replace('.', ',')} kr</b>/km${c.loan ? ' uden lån' : ''}</span>` : ''}${c.loan ? `<span class="muted">heraf billån ${kr(c.loan / 12)}/md</span>` : ''}</div>
      ${syn ? `<div class="muted" style="font-size:12.5px">🔧 Næste syn senest ca. ${syn.getDate()}. ${MONL[syn.getMonth()]} ${syn.getFullYear()} (indkaldelse i e-Boks ca. 8 uger før)</div>` : ''}
      <details class="fold" style="margin:4px 0 0"><summary style="font-size:12.5px">Hvad tæller med (${c.lines.length})</summary><ul style="margin:4px 0 0;padding-left:18px;font-size:12.5px;color:var(--ink-2)">${c.lines.map(x => `<li>${esc(x.l.name)}: ${kr(x.t)}/år</li>`).join('')}</ul></details></div>`; }).join('');
  let second = '';
  if (cars.length >= 2){ const c2 = cars.slice().sort((a, b) => (a.tot - a.loan) - (b.tot - b.loan))[0], fixed = c2.tot - c2.loan;
    second = `<div class="box" style="margin-top:8px"><h4 style="margin:0 0 4px">Betaler bil nr. 2 sig?</h4><p style="margin:0;font-size:13.5px">${esc(c2.short)} koster ${kr(fixed)} om året${c2.loan ? ' (uden billån)' : ''} = ${kr(fixed / 12)}/md${c2.km ? ` eller ${String((fixed / c2.km).toFixed(2)).replace('.', ',')} kr/km ved ${fmt(c2.km)} km` : ''}${/benzin|diesel|brændstof/i.test(c2.lines.map(x => x.l.name).join(' ')) ? '' : ' – plus benzin, som ikke står i budgettet'}.
      Den betaler sig, hvis de ture I kører i den, ellers ville koste mere end ${kr(fixed / 12)}/md med bus, tog, cykel, delebil eller ekstra km i den anden bil. Husk også bilens salgsværdi.</p></div>`; }
  // billån
  const li = carLoanInfo(b); let loan = '';
  if (li){
    const extra = Math.max(0, parseNum(store.get('car.extra') || '1000'));
    const head = `<h4 style="margin:0 0 4px">${esc(li.l.name)}: ekstra afdrag eller opsparing?</h4>`;
    if (li.rest == null || !li.rate || !li.pay){
      loan = `<div class="box" style="margin-top:8px">${head}<p style="margin:0 0 6px;font-size:13.5px">Skriv restgælden fra netbanken, så regner appen ud, hvornår lånet er betalt, og hvad ekstra afdrag giver.</p><button class="btn small primary" data-act="carLoanEdit">Udfyld billån</button></div>`;
    } else {
      const base = loanRun(li.rest, li.rate, li.pay), withX = extra ? loanRun(li.rest, li.rate, li.pay + extra) : null, a0 = li.asOf ? new Date(li.asOf + 'T12:00:00') : now;
      if (!base) loan = `<div class="box" style="margin-top:8px">${head}<p style="margin:0;font-size:13.5px">Ydelsen dækker ikke renten – tjek tallene.</p><button class="btn small" data-act="carLoanEdit">Ret</button></div>`;
      else { const end = addMonths(a0, base.n), eff = li.rate * (1 - DEDUCT), save = withX ? base.int - withX.int : 0, endX = withX ? addMonths(a0, withX.n) : null;
        const after = Math.round(li.pay * 24 * 1);
        loan = `<div class="box" style="margin-top:8px">${head}
          <p style="margin:0 0 6px;font-size:13.5px">Restgæld ${kr(li.rest)} (${esc(dkDate(li.asOf || todayStr()))}) · ${String(li.rate).replace('.', ',')} % · ydelse ${kr(li.pay)}/md → <b>betalt ca. ${MONL[end.getMonth()]} ${end.getFullYear()}</b>. Resten af renten: ca. ${kr(base.int)}.</p>
          <label class="muted" style="font-size:13px;display:inline-flex;gap:6px;align-items:center">Ekstra afdrag pr. md <input class="inp num" style="width:100px" inputmode="numeric" data-carx value="${extra ? fmt(extra) : ''}" placeholder="0"></label>
          ${withX ? `<p style="margin:6px 0 0;font-size:13.5px">Med ${kr(extra)} ekstra om måneden er lånet betalt <b>${MONL[endX.getMonth()]} ${endX.getFullYear()}</b> (${base.n - withX.n} måneder før), og I sparer ca. <b>${kr(save)}</b> i renter (${kr(save * (1 - DEDUCT))} efter rentefradrag).</p>` : ''}
          <p style="margin:6px 0 0;font-size:13px;color:var(--ink-2)">Ekstra afdrag svarer til et sikkert, skattefrit afkast på ca. <b>${String(eff.toFixed(1)).replace('.', ',')} %</b> efter rentefradrag (ca. ${Math.round(DEDUCT * 100)} %). En opsparingskonto giver typisk mindre efter skat. Aktier kan give mere – med risiko. Behold altid en buffer, og spørg banken, om ekstra afdrag er gebyrfrit.</p>
          <p style="margin:6px 0 0;font-size:13px"><b>Opsparing til næste bil:</b> Når lånet er betalt, kan I fortsætte med at sætte ${kr(li.pay)}/md til side. Efter 2 år har I ca. ${kr(after)} til næste bil – uden at budgettet mærker forskel.</p>
          <div style="margin-top:6px"><button class="btn small ghost" data-act="carLoanEdit">Ret billån</button></div></div>`; }
    }
  }
  const tot = sum(cars.map(c => c.tot));
  return `<div class="card" id="carCard"><h2>Hvad koster bilerne? <span class="hint">${kr(tot / 12)}/md i alt</span></h2>
    <p class="muted" style="margin:0 0 6px;font-size:13px">Forsikring, afgift, service, opladning og billån fra budget ${esc(String(b.year))}. Km pr. år står under Forsikringer → Tilbud → Jeres oplysninger.</p>
    ${rows}${second}${loan}</div>`;
}
function carLoanModal(){
  const b = remBudget(), li = carLoanInfo(b); if (!li) return;
  openModal(`<h2>${esc(li.l.name)}</h2><p class="muted" style="margin:0 0 12px">Restgælden står i netbanken under lånet eller på årsoversigten.</p>
    <div class="row2"><label class="field">Restgæld (kr)<input class="inp num" id="clR" inputmode="decimal" value="${li.rest != null ? fmt(li.rest) : ''}"></label>
    <label class="field">Pr. dato<input class="inp" type="date" id="clD" value="${esc(li.asOf || todayStr())}"></label></div>
    <div class="row2" style="margin-top:8px"><label class="field">Rente (%)<input class="inp num" id="clC" inputmode="decimal" value="${li.rate != null ? String(li.rate).replace('.', ',') : ''}"></label>
    <label class="field">Ydelse pr. md (kr)<input class="inp num" id="clP" inputmode="decimal" value="${li.pay ? fmt(li.pay) : ''}"></label></div>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="clGo">Gem</button></div>`, () => {
    MODAL_ACTS = { clGo(){ const v = id => $(id).value.trim(); const nd = Object.assign({}, li.m, {rest: v('#clR') ? parseNum(v('#clR')) : null, date: v('#clD') || todayStr(), kupon: v('#clC') ? parseNum(v('#clC')) : null, pay: v('#clP') ? parseNum(v('#clP')) : null, src: 'indtastet'});
      S.loans = Object.assign({lines: {}}, S.loans); S.loans.lines = Object.assign({}, S.loans.lines, {[li.l.id]: nd}); saveLoans(); closeModal(); render(); toast('Gemt'); } };
  });
}

/* ---------- Børneopsparing ---------- */
const KS_YEAR = 6000, KS_MAX = 72000, KS_OPEN_AGE = 14;
function kidSaveData(){ return Object.assign({}, (S.hh || {}).kidSave); }
function kidSaveRows(){
  const now = new Date(), Y = now.getFullYear(), ks = kidSaveData();
  return (S.hh.children || []).map(k => { const p = ymParse(k.born); if (!p) return null; const s = ks[k.name] || {};
    const age = Y - p.y - (now.getMonth() < p.m ? 1 : 0), openBy = p.y + KS_OPEN_AGE, has = s.has === 'ja' ? true : s.has === 'nej' ? false : null;
    const endY = +s.end || (has ? p.y + 18 : Math.min(p.y + 21, Math.max(p.y + 18, Y + 7)));
    const rate = s.rate != null && s.rate !== '' ? +s.rate : 2, yearly = Math.min(KS_YEAR, s.yearly != null && s.yearly !== '' ? +s.yearly : KS_YEAR);
    let bal = has ? (+s.bal || 0) : 0, paid = has ? (+s.paid || bal) : 0; const r = rate / 100;
    const canOpen = !has && Y <= openBy;
    if (has || canOpen) for (let y = Y; y < endY; y++){ const dep = y === Y && s.paidY === Y ? 0 : Math.max(0, Math.min(yearly, KS_MAX - paid)); bal = bal * (1 + r) + dep; paid += dep; }
    // Mål: hvad mangler, og hvordan nås det (højst KS_YEAR pr. kalenderår)
    const goal = has ? (+s.goal || 0) : 0, b0 = has ? (+s.bal || 0) : 0, gap = goal ? Math.max(0, goal - b0) : 0, n = Math.max(0, endY - Y);
    let selfY = null; if (gap && b0 > 0 && r > 0){ const yrs = Math.ceil(Math.log(goal / b0) / Math.log(1 + r)); if (Y + yrs <= endY) selfY = Y + yrs; }
    const nowMax = s.paidY === Y ? 0 : KS_YEAR, plan = []; { let left = gap, y = Y + (s.paidY === Y ? 1 : 0); while (left > 0.5 && y <= endY && plan.length < 12){ const d = Math.min(KS_YEAR, left); plan.push([y, Math.round(d)]); left -= d; y++; } }
    const perMo = gap && n > 0 && !selfY ? Math.max(0, Math.ceil((goal - b0 * Math.pow(1 + r, n)) / (r ? (Math.pow(1 + r, n) - 1) / r : n) / 12)) : 0;
    return {k, p, s, age, openBy, has, canOpen, endY, endAge: endY - p.y, rate, yearly, value: Math.round(bal), paid: Math.round(paid), lastChance: canOpen && Y === openBy, goal, gap: Math.round(gap), selfY, plan, perMo, nowMax}; }).filter(Boolean);
}
function kidSaveCard(){
  const rows = kidSaveRows(); if (!rows.length) return '';
  const Y = new Date().getFullYear(), urgent = rows.filter(r => r.lastChance && r.has == null).length, unknown = rows.filter(r => r.has == null).length;
  const efs = (() => { try { return efsKids(); } catch (e){ return []; } })();
  const body = rows.map((r, ri) => { const e = efs.find(x => x.name === r.k.name), ey = e ? ymParse(e.start) : null;
    let st;
    if (r.has === false) st = `<span class="muted" style="font-size:12.5px">Ingen børneopsparing – det er et frivilligt tilvalg</span>`;
    else if (r.has == null) st = r.canOpen ? `<span class="badge">kan oprettes til og med 31.12.${r.openBy} (frivilligt)</span>` : `<span class="muted" style="font-size:12.5px">Har ${esc(r.k.name)} en børneopsparing? (kunne oprettes til og med ${r.openBy})</span>`;
    else st = '<span class="badge good">✓ har børneopsparing</span>';
    const goalH = r.has && r.goal ? (r.gap ? `<div style="font-size:13.5px;margin-top:3px">🎯 Mål ${kr(r.goal)} – ${kr(r.gap)} til målet.${r.selfY ? ` Uden indskud nås målet af sig selv ca. ${r.selfY} ved ${String(r.rate).replace('.', ',')} % rente.` : ''} ${r.plan.length ? (r.selfY ? 'Vil I nå det før, kan I ' : 'Vil I nå det, kan I fx ') + 'indsætte ' + r.plan.map(([y, v]) => `${kr(v)} ${y === Y ? 'inden 31.12.' + Y : 'i ' + y}`).join(' og ') + (r.plan.length > 1 ? ` (højst ${kr(KS_YEAR)} pr. år)` : '') + (r.perMo && !r.selfY ? ` – eller ca. ${kr(r.perMo)}/md frem til ${r.endY}` : '') + '.' : ''} <span class="muted">Helt frivilligt${r.s.remind ? ' · I får en påmindelse før nytår' : ''}.</span></div>` : `<div style="font-size:13.5px;margin-top:3px">🎯 Mål ${kr(r.goal)} – <b>nået ✓</b></div>`) : '';
    const calc = (r.has || (r.canOpen && r.has == null)) ? goalH + `<div style="font-size:13.5px;margin-top:3px">${r.has ? `Saldo ${kr(+r.s.bal || 0)} · ` : 'Hvis I opretter nu: '}${r.yearly ? `${kr(r.yearly)}/år (${kr(r.yearly / 12)}/md)` : 'uden nye indskud'} til ${r.endY} → ca. <b>${kr(r.value)}</b>, når ${esc(r.k.name)} er ${r.endAge} år <span class="muted">(${String(r.rate).replace('.', ',')} % om året, skattefrit)</span></div>` : '';
    return `<div class="paprow" id="ks-${ri}" style="align-items:flex-start"><span aria-hidden="true">🧒</span><span class="pn"><b>${esc(r.k.name)}</b> <span class="muted" style="font-size:12.5px">· ${r.age} år${ey ? ` · efterskole ${MONL[ey.m]} ${ey.y}` : ''}</span><div>${st}</div>${calc}</span></div>`; }).join('');
  return `<div class="card" id="kidSaveCard"><h2>Børneopsparing ${urgent ? `<span class="badge stb">kan oprettes til 31.12.${Y}</span>` : ''}</h2>
    <p class="muted" style="margin:0 0 6px;font-size:13px">Et frivilligt tilvalg – appen regner kun på det, I selv vælger. Op til ${kr(KS_YEAR)} om året pr. barn (højst ${kr(KS_MAX)} i alt). Renter og afkast er skattefri. Kontoen skal oprettes senest i det år, barnet fylder 14, og pengene er bundet i mindst 7 år (senest til 21 år).</p>
    ${body}
    <p style="font-size:13px;color:var(--ink-2);margin:8px 0 0">Børneopsparingen er barnets penge og bundet, så den kan <b>ikke</b> bruges til efterskolen. Efterskoleopsparingen er jeres egen og skal stadig dække efterskolen – flyt ikke penge derfra. Spørg banken om regler og om pengene kan investeres.</p>
    <div style="margin-top:8px"><button class="btn small ghost" data-act="kidSaveEdit">${unknown ? 'Fortæl om jeres børneopsparing' : 'Ret oplysninger'}</button></div></div>`;
}
function kidSaveModal(){
  const rows = kidSaveRows(); if (!rows.length) return;
  openModal(`<h2>Børneopsparing</h2><p class="muted" style="margin:0 0 10px">Alt er frivilligt – lad felterne stå tomme, hvis I ikke vil bruge børneopsparing. Saldoen står i netbanken. Afkast er det, I regner med pr. år (en konto giver typisk 1–3 %, investeret mere – med risiko).</p>
    ${rows.map(r => { const s = r.s; return `<fieldset class="box" data-ks="${esc(r.k.name)}" style="margin-bottom:8px;border:1px solid var(--line)"><h4 style="margin:0 0 6px">${esc(r.k.name)}</h4>
      <div class="row2"><label class="field">Har børneopsparing<select class="inp" data-k="has"><option value="">Ved ikke</option><option value="ja" ${s.has === 'ja' ? 'selected' : ''}>Ja</option><option value="nej" ${s.has === 'nej' ? 'selected' : ''}>Nej</option></select></label>
      <label class="field">Saldo nu (kr)<input class="inp num" data-k="bal" inputmode="decimal" value="${s.bal ? fmt(s.bal) : ''}"></label></div>
      <div class="row2" style="margin-top:6px"><label class="field">Indskud pr. år (kr)<input class="inp num" data-k="yearly" inputmode="decimal" value="${s.yearly != null && s.yearly !== '' ? fmt(s.yearly) : ''}" placeholder="${fmt(KS_YEAR)}"></label>
      <label class="field">Mål (kr)<input class="inp num" data-k="goal" inputmode="decimal" value="${s.goal ? fmt(s.goal) : ''}" placeholder="fx 30.000"></label></div>
      <div class="row2" style="margin-top:6px"><label class="field">Bundet til år<input class="inp num" data-k="end" inputmode="numeric" value="${esc(s.end || '')}" placeholder="${r.endY}"></label></div>
      <div class="row2" style="margin-top:6px"><label class="field">Forventet afkast (%)<input class="inp num" data-k="rate" inputmode="decimal" value="${s.rate != null && s.rate !== '' ? String(s.rate).replace('.', ',') : ''}" placeholder="2"></label>
      <label class="chk" style="align-self:end"><input type="checkbox" data-k="paidY" ${s.paidY === new Date().getFullYear() ? 'checked' : ''}><span>Årets indskud er betalt</span></label></div>
      <label class="chk" style="margin-top:6px"><input type="checkbox" data-k="remind" ${s.remind ? 'checked' : ''}><span>Mind mig om indskud før nytår (huskeliste og årshjul)</span></label></fieldset>`; }).join('')}
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="ksGo">Gem</button></div>`, sheet => {
    MODAL_ACTS = { ksGo(){ const ks = kidSaveData();
      $$('[data-ks]', sheet).forEach(f => { const g = k => f.querySelector(`[data-k="${k}"]`), v = k => g(k).value.trim();
        ks[f.dataset.ks] = {has: v('has'), bal: v('bal') ? parseNum(v('bal')) : null, yearly: v('yearly') ? parseNum(v('yearly')) : null, end: v('end') ? +v('end') : null, rate: v('rate') ? parseNum(v('rate')) : null, goal: v('goal') ? parseNum(v('goal')) : null, asOf: todayStr(), paidY: g('paidY').checked ? new Date().getFullYear() : null, remind: g('remind').checked}; });
      S.hh = Object.assign({}, S.hh, {kidSave: ks}); saveHH(); closeModal(); render(); toast('Gemt'); } };
  });
}

/* ---------- Ejendomsvurdering (læses af Claude) ---------- */
function vurdInfo(){ const v = (S.papers || {}).vurdering; return v && typeof v === 'object' ? v : null; }
function vurdDet(v){
  const bits = [v.year && 'Vurdering ' + v.year + (v.final === false ? ' (foreløbig)' : ''), +v.value && 'ejendomsværdi ' + kr(+v.value), +v.land && 'grundværdi ' + kr(+v.land), v.tax && +v.tax.total && 'ejendomsskat ' + kr(+v.tax.total) + '/år' + (v.tax.year ? ' fra ' + v.tax.year : ''), vurdDeadline() && 'klagefrist ' + dkDate(v.deadline)].filter(Boolean);
  return `<div style="font-size:12.5px;margin-top:2px">${esc(bits.join(' · '))}</div>${v.text ? `<div class="ai" style="font-size:12.5px;margin-top:2px">${md(String(v.text))}</div>` : ''}`;
}
function vurdDeadline(){ const v = vurdInfo(); if (!v || !v.deadline || v.complained) return null; const d = new Date(v.deadline + 'T12:00:00'); return isNaN(d) ? null : d; }

/* ---------- Familiens årshjul ---------- */
function wheelEvents(){
  const now = new Date(); now.setHours(0, 0, 0, 0); const end = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate()), Y = now.getFullYear(), ev = [], D = 864e5;
  const add = (d, ic, t, note, k, x) => { if (d && d >= now && d <= end) ev.push(Object.assign({d: new Date(d), ic, t, note: note || '', k: k || (ic + t)}, x || {})); };
  const b = remBudget();
  // Forsikringer: fornyelse
  try { const grp = {}; insLines(b).forEach(({l}) => { const m = (S.ins.lines || {})[l.id]; if (!m || !m.renewal || !sum(l.amounts) || viaOf(l) !== 'selskab') return;
    [Y, Y + 1].forEach(y => { const rd = new Date(y, +m.renewal - 1, 1), k = (m.provider || '') + rd.getTime(); (grp[k] = grp[k] || {rd, prov: m.provider, names: []}).names.push(l.name); }); });
    Object.values(grp).forEach(g => { add(new Date(g.rd - 30 * D), '🛡', `Opsig senest i dag, hvis I vil skifte: ${g.names.join(', ')}`, `${g.prov ? g.prov + ' – ' : ''}fornyes 1. ${MONL[g.rd.getMonth()]}. Sammenlign prisen først.`, 'ins' + g.rd.getTime(), {href: '#forsikringer'}); }); } catch (e){}
  // Frister på forslag
  try { Object.entries((S.tips || {}).items || {}).forEach(([id, x]) => { if (x && !x.hidden && x.due && !/droppet|gennemfoert/.test((S.sv.items['tip:' + id] || {}).status || '')) add(new Date(x.due + 'T00:00:00'), String(x.icon || '💡').slice(0, 4), `Sidste frist: ${x.dueText || x.title}`, '', 'tip' + id, {href: x.dueHref || '#besparelser'}); }); } catch (e){}
  // Forsikringspapirer ved fornyelse
  try { const grp = {}; [Y, Y + 1].forEach(y => papersFor(y).filter(r => r.k === 'pol' && r.need.length).forEach(r => { const k = r.prov + (+r.from); (grp[k] = grp[k] || {r, names: []}).names.push(r.name); }));
    Object.values(grp).forEach(({r, names}) => add(r.from, '📄', `Upload police og betalingsoversigt: ${names.join(', ')}`, `${r.prov ? 'Hentes hos ' + r.prov + ' – ' : ''}fornyes ${r.ren}.`, 'pol' + r.prov + (+r.from), {href: '#oversigt/paperCard'})); } catch (e){}
  // Dokumenter
  try { [Y, Y + 1].forEach(y => papersFor(y).filter(r => r.k !== 'pol' && r.k !== 'vurd').forEach(r => add(r.from, r.k === 'aars' || r.k === 'forsk' ? '🏛' : '📑', r.k === 'aars' ? `Årsopgørelsen for ${y - 1} er klar – tjek den` : r.k === 'forsk' ? `Forskudsopgørelsen for ${y + 1} er klar – tjek den` : `Upload: ${r.name}`, r.both ? 'For jer begge – ' + (r.why || '') : r.why, 'pap' + (r.wid || r.lid), {up: r.lid, miss: r.both ? r.miss : null, done: r.present}))); } catch (e){}
  // Skat
  [Y, Y + 1].forEach(y => add(new Date(y, 6, 1), '🏛', 'Sidste frist: betal restskat frivilligt uden procenttillæg', 'Kun hvis årsopgørelsen viser restskat. Betal på skat.dk.', 'rest' + y, {href: '#ideer/taxCard'}));
  // Syn
  try { (carList() || []).forEach(c => { const s = nextSyn(c.reg); if (!s) return; add(new Date(s - 56 * D), '🔧', `Book syn til ${c.short}`, `Skal være synet senest ${s.getDate()}. ${MONL[s.getMonth()]} ${s.getFullYear()}. Indkaldelsen kommer i e-Boks.`, 'synb' + c.k, {href: '#familie/carCard'}); add(s, '🔧', `Syn senest i dag: ${c.short}`, '', 'syn' + c.k, {href: '#familie/carCard'}); }); } catch (e){}
  // Efterskole
  try { efsKids().forEach(k => { const s = ymParse(k.start); if (s) add(new Date(s.y, s.m, 1), '🎒', `${k.name} starter på efterskole`, `Første rate trækkes fra efterskoleopsparingen.`, 'efs' + k.name, {href: '#familie/efsCard'});
    const dp = ymParse(k.depYm); if (k.dep && dp) add(new Date(dp.y, dp.m, 1), '🎒', `Efterskole: indskud for ${k.name} (${kr(k.dep)})`, 'Trækkes fra efterskoleopsparingen.', 'efsd' + k.name, {href: '#familie/efsCard'});
    if (s && !k.known) add(new Date(s.y - 1, 9, 1), '🎒', `Få den endelige pris for ${k.name}s efterskoleår`, 'Skriv den i efterskoleplanen under Familie.', 'efsp' + k.name, {href: '#familie/efsCard'}); }); } catch (e){}
  // Faste overførsler der skal rettes
  try { [Y, Y + 1].forEach(y => { const bb = S.years[String(y)]; if (!bb) return; transferLines(bb).forEach(x => x.ch.forEach(c => (S.hh.trDone || {})[trKey(y, x.l.id, c.m)] ? null : add(lastBankDay(y, c.m), '🏦', `Ret fast overførsel: ${x.l.name} ${fmt(c.from)} → ${fmt(c.to)} kr`, 'Sidste bankdag i måneden før.', 'tr' + y + x.l.id + c.m, {href: '#oversigt/trCard'}))); }); } catch (e){}
  // Lån der slutter
  try { const li = carLoanInfo(b); if (li && li.rest != null && li.rate && li.pay){ const r = loanRun(li.rest, li.rate, li.pay); if (r){ const e = addMonths(li.asOf ? new Date(li.asOf + 'T12:00:00') : now, r.n); add(e, '🚗', `${li.l.name} er betalt`, `Overvej at fortsætte med ${kr(li.pay)}/md til bilopsparing.`, 'carloan', {href: '#familie/carCard'}); } } } catch (e){}
  // Børneopsparing
  try { kidSaveRows().forEach(r => { if (r.canOpen && r.has == null) add(new Date(r.openBy, 11, 31), '🧒', `Sidste mulighed for at oprette børneopsparing til ${r.k.name} (frivilligt)`, `Indskud op til ${kr(KS_YEAR)} om året, skattefrit.`, 'ks' + r.k.name, {href: '#familie/kidSaveCard'});
    if (!r.s.remind) return;
    if (r.has && r.goal) r.plan.forEach(([y, v]) => add(new Date(y, 11, 15), '🧒', `Indsæt ${kr(v)} på ${r.k.name}s børneopsparing (mål ${kr(r.goal)})`, 'Skal være på kontoen inden nytår – højst ' + kr(KS_YEAR) + ' pr. år.', 'ksg' + r.k.name + y, {href: '#familie/kidSaveCard'}));
    else if (r.has && r.yearly && r.endY > Y) [Y, Y + 1].forEach(y => { if (y < r.endY) add(new Date(y, 11, 15), '🧒', `Indbetal årets børneopsparing til ${r.k.name} (${kr(r.yearly)})`, 'Skal være på kontoen inden nytår.', 'ksi' + r.k.name + y, {href: '#familie/kidSaveCard'}); }); }); } catch (e){}
  // Ejendomsvurdering
  { const dl = vurdDeadline(), v = vurdInfo(); if (dl){ add(new Date(dl - 14 * D), '🏠', 'Ejendomsvurdering: klagefristen udløber om 14 dage', v.verdict === 'klag' ? 'Claude anbefaler at klage.' : 'Tjek Claudes vurdering i Dokumenter.', 'vurd14', {href: '#oversigt/paperCard'}); add(dl, '🏠', 'Sidste frist for at klage over ejendomsvurderingen', v.verdict === 'klag' ? 'Claude anbefaler at klage.' : '', 'vurd', {href: '#oversigt/paperCard'}); } }
  return ev.sort((a, b) => a.d - b.d || a.t.localeCompare(b.t));
}
/* direkte handling ud for en dato: upload-knap til dokumenter, ellers et link til det rigtige kort */
function evAct(e){
  if (e.up){
    if (e.done) return '<span class="badge good">✓ Uploadet</span>';
    if (S.assets) return e.miss ? `<span class="evbtns">${(e.miss.length ? e.miss : adults()).map(p => upBtn(e.up, p, false, 'Upload ' + p)).join('')}</span>` : upBtn(e.up, '', true, 'Upload');
    return `<a class="btn small" href="#oversigt/paperCard">Åbn</a>`;
  }
  return e.href ? `<a class="btn small" href="${e.href}">Åbn</a>` : '';
}
function wheelCard(){
  const ev = wheelEvents(); if (!ev.length) return '';
  const now = new Date(), soon = ev.filter(e => (e.d - now) / 864e5 <= 92), rest = ev.filter(e => (e.d - now) / 864e5 > 92);
  const byMonth = list => { let out = '', cur = ''; list.forEach(e => { const mk = MONL[e.d.getMonth()] + ' ' + e.d.getFullYear(); if (mk !== cur){ cur = mk; out += `<h4 class="whm">${esc(mk[0].toUpperCase() + mk.slice(1))}</h4>`; }
    out += `<div class="whrow"><span class="whd">${e.d.getDate()}.</span><span aria-hidden="true">${e.ic}</span><span class="pn">${esc(e.t)}${e.note ? `<div class="muted" style="font-size:12.5px">${esc(e.note)}</div>` : ''}</span><span class="eva">${evAct(e)}</span></div>`; }); return out; };
  return `<div class="card" id="wheelCard"><h2>Familiens årshjul <span class="hint">næste 12 måneder · ${ev.length} datoer</span></h2>
    <p class="muted" style="margin:0 0 4px;font-size:13px">Frister og datoer samlet fra forsikringer, skat, dokumenter, biler, efterskole, overførsler og børneopsparing.</p>
    ${byMonth(soon) || '<p class="muted">Intet de næste 3 måneder.</p>'}
    ${rest.length ? `<details class="fold" style="margin-top:6px"><summary>Resten af året (${rest.length})</summary>${byMonth(rest)}</details>` : ''}
    <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">${S.dl ? '<button class="btn small" data-act="wheelIcs">📅 Læg i kalenderen (.ics)</button>' : ''}</div></div>`;
}
function icsEsc(s){ return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
function icsFold(line){ const out = []; let s = line; while (new TextEncoder().encode(s).length > 73){ let i = 70; while (new TextEncoder().encode(s.slice(0, i)).length > 73) i--; out.push(s.slice(0, i)); s = ' ' + s.slice(i); } out.push(s); return out.join('\r\n'); }
function buildIcs(){
  const ev = wheelEvents(), p2 = n => String(n).padStart(2, '0'), ds = d => d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate());
  const st = new Date(), stamp = st.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Familiebudget//Aarshjul//DA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Familiens årshjul'];
  ev.forEach(e => { const nx = new Date(e.d.getFullYear(), e.d.getMonth(), e.d.getDate() + 1), uid = 'fb-' + ds(e.d) + '-' + nrm(e.k).slice(0, 40) + '@familiebudget';
    L.push('BEGIN:VEVENT', 'UID:' + uid, 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + ds(e.d), 'DTEND;VALUE=DATE:' + ds(nx), 'SUMMARY:' + icsEsc(e.ic + ' ' + e.t), e.note ? 'DESCRIPTION:' + icsEsc(e.note) : null, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(e.t), 'TRIGGER:-PT15H', 'END:VALARM', 'END:VEVENT'); });
  L.push('END:VCALENDAR');
  return L.filter(Boolean).map(icsFold).join('\r\n') + '\r\n';
}

/* ---------- MOBIL OG STREAMING (settings/telecom) ----------
   Ligesom El: familiens nuværende abonnementer og behov (data pr. person, musik, hvilke streamingtjenester I vil have),
   en liste over markedspriser og egne tilbud, og en beregning af den billigste samlede opsætning, der dækker behovet.
   Streamingtjenester deles i husstanden (profiler); musik er personlig. */
const TEL_SETUP_MONTHS = 24;
const telLid = id => 'mobiltilbud-' + id;
const telLines = () => Object.entries((S.tel || {}).lines || {}).filter(([, l]) => l && !l.hidden).map(([id, l]) => Object.assign({id}, l)).sort((a, b) => (+a.order || 9) - (+b.order || 9));
const telSvc = () => Object.entries((S.tel || {}).svc || {}).filter(([, s]) => s && !s.hidden).map(([id, s]) => Object.assign({id}, s));
const telProv = () => Object.entries((S.tel || {}).providers || {}).filter(([, p]) => p && !p.hidden).map(([id, p]) => Object.assign({id}, p));
const telMusikKr = () => +((S.tel || {}).musikKr) || 0;
const telPm = p => (+p.fee || 0) + (+p.setup || 0) / TEL_SETUP_MONTHS; // kr/md inkl. oprettelse fordelt
const telGbOk = (p, l) => !(+l.gb > 0) || +p.gb >= +l.gb || p.gb == null && p.cat === 'pakke' && p.gbFree;
const telIncl = (p, k) => (p.includes || []).includes(k);
function telMarketReq(){ const r = (S.req || {}).telMarket, last = (S.tel || {}).marketRun; return r && (!last || r > last) ? r : null; }
// Pris for en tjeneste, der ikke er med i et abonnement: tilkøbsprisen hos selskabet, ellers direkte pris – og kun de måneder, I har den (m)
function telSvcKr(s, addons){ const a = (addons || []).map(x => x && x[s.id]).filter(v => v != null && v !== '').map(Number), d = s.kr == null || s.kr === '' ? null : +s.kr, all = d == null ? a : a.concat(d);
  return all.length ? {kr: Math.min(...all) * (s.m == null ? 12 : s.m) / 12, unk: false} : {kr: 0, unk: true}; }
// Alle opsætninger, der dækker behovet, billigste først (kr/md). Én person kan bære en pakke med streaming;
// de øvrige får det billigste mobilabonnement med nok data. Musik er enten med i abonnementet eller købes separat
// (pr. person eller som familieabonnement, hvis det er billigere).
function telOptions(ov){
  const T = S.tel || {}, L = ov ? ov.L : telLines(), need = ov ? ov.need : telSvc().filter(s => s.need), MK = telMusikKr(), MF = +T.musikFamKr || 0;
  if (!L.length) return [];
  const mobs = telProv().filter(p => p.cat === 'mobil'), cheapest = arr => arr.reduce((b, p) => !b || telPm(p) < telPm(b) ? p : b, null);
  const ch = L.map(l => { const ok = mobs.filter(p => telGbOk(p, l)); return {inc: cheapest(ok.filter(p => telIncl(p, 'musik'))), exc: cheapest(ok)}; });
  if (ch.some(c => !c.exc)) return [];
  const musCost = n => n <= 0 ? 0 : MF > 0 ? Math.min(n * MK, MF) : n * MK;
  const sep = (list, p) => list.map(s => Object.assign({id: s.id, name: s.name}, telSvcKr(s, p ? [p.addons] : [])));
  const carriers = [null];
  const hasCarry = L.some(l => l.carry);
  telProv().filter(p => p.cat === 'pakke').forEach(p => L.forEach((c, ci) => { if ((!hasCarry || c.carry) && telGbOk(p, c)){ carriers.push({p, ci}); if (+p.pick > 0 && c.musik) carriers.push({p, ci, noMus: true}); } })); // noMus: brug ikke et valg på musik
  const out = [];
  carriers.forEach(cr => {
    let rest = need, got = [], cMus = false;
    if (cr){ const p = cr.p, c = L[cr.ci], pf = p.pickFrom && p.pickFrom.length ? p.pickFrom : null;
      rest = need.filter(s => !telIncl(p, s.id)); got = need.filter(s => telIncl(p, s.id)).map(s => s.name); cMus = telIncl(p, 'musik');
      const cand = rest.filter(s => !pf || pf.includes(s.id)).map(s => ({id: s.id, name: s.name, v: telSvcKr(s, [p.addons]).unk ? 999 : telSvcKr(s, [p.addons]).kr}));
      if (!cr.noMus && c.musik && !cMus && (!pf || pf.includes('musik'))) cand.push({id: 'musik', name: 'Musik', v: MK});
      cand.sort((x, y) => y.v - x.v).slice(0, +p.pick || 0).forEach(x => { got.push(x.name + ' (valgt)'); if (x.id === 'musik') cMus = true; else rest = rest.filter(s => s.id !== x.id); }); }
    const others = L.map((l, i) => i).filter(i => !cr || i !== cr.ci), mi = others.filter(i => L[i].musik && ch[i].inc);
    let best = null;
    for (let m = 0; m < (1 << mi.length); m++){
      const lines = []; let pkShare = 0;
      L.forEach((l, i) => {
        if (cr && i === cr.ci){ const pm = telPm(cr.p), own = Math.min(pm, cr.p.mobPart != null && cr.p.mobPart !== '' ? +cr.p.mobPart : telPm(ch[i].exc));
          pkShare = pm - own; lines.push({id: l.id, pid: cr.p.id, who: l.who, name: cr.p.name, kr: own, carrier: true, mus: l.musik && !cMus}); return; }
        const k = mi.indexOf(i), useInc = k >= 0 && (m >> k & 1), p = useInc ? ch[i].inc : ch[i].exc;
        lines.push({id: l.id, pid: p.id, who: l.who, name: p.name, kr: telPm(p), mus: l.musik && !telIncl(p, 'musik')});
      });
      const ext = lines.filter(x => x.mus).length, fam = MF > 0 && MF < ext * MK;
      lines.forEach(x => { if (x.mus){ x.kr += musCost(ext) / ext; x.name += fam ? ' + musik (andel af familieabonnement)' : ' + musik købt separat'; } });
      const st = sep(rest, cr && cr.p), mo = lines.reduce((t, x) => t + x.kr, 0) + pkShare + st.reduce((t, x) => t + x.kr, 0);
      if (!best || mo < best.mo) best = {lines, stream: st, pk: cr ? cr.p : null, who: cr ? L[cr.ci].who : '', pkShare, got, mo};
    }
    out.push(best);
  });
  out.forEach(o => { o.unk = o.stream.filter(x => x.unk).map(x => x.name); o.shared = o.pkShare + o.stream.reduce((t, x) => t + x.kr, 0); });
  out.sort((a, b) => a.mo - b.mo);
  const seen = new Set(); return out.filter(o => { const k = o.lines.map(x => x.pid).join('|'); if (seen.has(k)) return false; seen.add(k); return true; });
}
// Nu: hver persons egen del (mobFee = mobildelen, hvis abonnementet også bærer fælles streaming) og den fælles streaming.
const telOwnNow = l => l.mobFee != null && l.mobFee !== '' ? +l.mobFee : +l.fee || 0;
const telSharedNow = () => telLines().reduce((a, l) => a + (+l.fee || 0) - telOwnNow(l), 0) + (+((S.tel || {}).extra) || 0);
const telNow = () => telLines().reduce((a, l) => a + (+l.fee || 0), 0) + (+((S.tel || {}).extra) || 0);
function telBest(){ const o = telOptions(), now = telNow(); if (!o.length || !now) return null; return {best: o[0], now, gain: (now - o[0].mo) * 12}; }
// Andre muligheder for én person (rene mobilabonnementer med nok data, billigste først).
function telAltsFor(l){
  const MK = telMusikKr();
  return telProv().filter(p => p.cat === 'mobil' && telGbOk(p, l)).map(p => ({name: p.name, kr: telPm(p) + (l.musik && !telIncl(p, 'musik') ? MK : 0), mus: l.musik && !telIncl(p, 'musik'), p}))
    .sort((a, b) => a.kr - b.kr).slice(0, 4);
}
function telCard(){
  const T = S.tel || {}, L = telLines(), sv = telSvc(), pr = telProv(), opts = telOptions(), now = telNow(), mr = T.marketRun;
  const dd = d => d ? dkDate(String(d).slice(0, 10)) : '';
  if (!L.length) return `<div class="card" id="telCard"><h2>Mobil og streaming</h2><p class="muted">Claude har ikke hentet jeres abonnementer endnu. Tryk på knappen, så finder Claude dem i jeres mails og henter markedspriser ${esc(readWhen())}.</p>${telMarketReq() ? `<span class="badge">⏳ Bestilt</span>` : '<button class="btn small" data-act="telMarket">🔄 Bed Claude hente abonnementer og markedspriser</button>'}</div>`;
  const b = opts[0], gain = b ? (now - b.mo) * 12 : 0;
  const md = v => kr(v).replace(' kr', '') + ' kr', dTag = (n, x) => Math.abs(n - x) < 0.5 ? '<span class="muted">samme</span>' : n > x ? `<span class="st-good">−${md(n - x)}</span>` : `<span class="st-warn">+${md(x - n)}</span>`;
  const head = (title, sub, n, x) => `<summary class="tsum"><span class="pn"><b>${title}</b><br><span class="muted" style="font-size:12px">${sub}</span></span><span class="tnum"><span>${md(n)}</span><span>${x == null ? '–' : md(x)}</span><span>${x == null ? '' : dTag(n, x)}</span></span></summary>`;
  const person = l => { const bl = b ? b.lines.find(x => x.id === l.id) : null, own = telOwnNow(l), alts = telAltsFor(l);
    return `<details class="tperson" id="telP-${esc(l.id)}">${head(esc(l.who), esc(l.plan || '–'), own, bl ? bl.kr : null)}
      <div class="tbody">
        <p><b>Nu:</b> ${esc(l.plan || '–')} – ${md(+l.fee || 0)}/md${own !== (+l.fee || 0) ? ` <span class="muted">(heraf mobil ${md(own)}, resten er fælles streaming)</span>` : ''}</p>
        <p><b>Behov:</b> ${+l.gb ? fmt(l.gb) + ' GB data' : 'data ukendt'}${l.musik ? ' · musik' : ' · ingen musik'}${l.carry ? ' · har familiens streaming' : ''} <button class="btn ghost small" data-act="telLine" data-id="${esc(l.id)}">Ret</button></p>
        ${bl ? `<p><b>Billigste samlet:</b> ${esc(bl.name)} – ${md(bl.kr)}/md${bl.carrier ? ' <span class="muted">(mobildelen af pakken – resten tæller under fælles streaming)</span>' : ''}</p>` : ''}
        ${alts.length ? `<p style="margin-bottom:2px"><b>Rene mobilabonnementer, der dækker behovet:</b></p><div class="tmini">${alts.map(a => `<div><span>${esc(a.name)}${a.mus ? ' <span class="muted">+ musik</span>' : ''}</span><span>${md(a.kr)}</span></div>`).join('')}</div>` : '<p class="muted">Intet abonnement i listen dækker data-behovet.</p>'}
      </div></details>`; };
  const shNow = telSharedNow(), carrier = L.find(l => l.carry);
  const shared = `<details class="tperson" id="telShared">${head('📺 Fælles streaming', b ? (b.pk ? 'via ' + esc(b.pk.name) + (b.stream.length ? ' + direkte' : '') : 'købt direkte hos tjenesterne') : '', shNow, b ? b.shared : null)}
    <div class="tbody">
      <p><b>Nu:</b> ${carrier ? 'på ' + esc(carrier.who) + 's abonnement – ' + md(+carrier.fee - telOwnNow(carrier)) + '/md' : md(shNow) + '/md'}${+T.extra ? ` + separate abonnementer ${md(+T.extra)}/md` : ''}</p>
      ${b ? `${b.pk ? `<p><b>I pakken</b> (${esc(b.who)}, andel ${md(b.pkShare)}/md): ${esc((b.got || []).join(', ') || '–')}</p>` : ''}
      ${b.stream.length ? `<p style="margin-bottom:2px"><b>Købt direkte:</b></p><div class="tmini">${b.stream.map(x => `<div><span>${esc(x.name)}</span><span>${x.unk ? 'pris ukendt' : md(x.kr)}</span></div>`).join('')}</div>` : ''}` : ''}
      <p class="muted" style="font-size:12px">Tjenesterne deles i familien via profiler. Vælg hvilke I vil have under “Streaming I vil have”.</p>
    </div></details>`;
  const optRow = (o, i) => `<div class="prow"><div class="pn"><b>${o.pk ? esc(o.pk.name) + ' (' + esc(o.who) + ')' : 'Rene mobilabonnementer + streaming købt direkte'}</b>${Math.abs(o.mo - now) < 1 ? ' <span class="badge">det I har nu</span>' : ''}<br><span class="muted" style="font-size:12px">${o.lines.map(x => esc(x.who) + ' ' + md(x.kr)).join(' · ')} · streaming ${md(o.shared)}</span></div>
    <div class="pv"><b>${kr(o.mo * 12)}</b><span style="font-size:12px">${o.mo < now ? `<span class="st-good">${kr((now - o.mo) * 12)} billigere</span>` : `<span class="muted">${kr((o.mo - now) * 12)} dyrere</span>`}</span></div></div>`;
  const svcRow = s => `<label class="prow" style="cursor:pointer"><div class="pn"><input type="checkbox" data-act="telNeed" data-id="${esc(s.id)}"${s.need ? ' checked' : ''}> <b>${esc(s.name)}</b>${s.note ? `<br><span class="muted" style="font-size:12px">${esc(s.note)}</span>` : ''}</div><div class="pv"><span style="font-size:12.5px">${s.kr == null || s.kr === '' ? 'pris ukendt' : kr(+s.kr) + '/md'}</span><button class="btn ghost small" data-act="telSvcEdit" data-id="${esc(s.id)}">Ret</button></div></label>`;
  const provRow = p => { const nd = nDocsOf(telLid(p.id));
    const m = [p.kind === 'tilbud' ? '📝 Jeres tilbud' : '🌐 Markedspris', dd(p.date), nd ? '📎 ' + nd : '', p.cat === 'pakke' ? 'mobil + streaming' : 'kun mobil', p.gb ? fmt(p.gb) + ' GB' : p.gbFree ? 'fri data' : '', (p.includes || []).length ? 'inkl. ' + (p.includes || []).map(k => ((T.svc || {})[k] || {}).name || (k === 'musik' ? 'musik' : k)).join(', ') : '', +p.pick ? fmt(p.pick) + ' valgfrie tjenester' : '', +p.binding ? 'binding ' + fmt(p.binding) + ' mdr' : ''].filter(Boolean).map(esc).join(' · ');
    return `<div class="prow"><div class="pn"><b>${esc(p.name || 'Uden navn')}</b><br><span class="muted" style="font-size:12px">${m}</span>${p.note ? `<br><span class="muted" style="font-size:12px">${esc(p.note)}</span>` : ''}</div><div class="pv"><b>${kr(+p.fee || 0)}/md</b><button class="btn ghost small" data-act="telEdit" data-id="${esc(p.id)}">Ret</button></div></div>`; };
  return `<div class="card" id="telCard"><h2>Mobil og streaming <span class="hint">${L.length} abonnementer</span></h2>
    <div class="tiles t3 mini">${tile('I betaler nu', kr(now * 12), kr(now) + '/md' + (T.nowNote ? ' · ' + esc(T.nowNote) : ''))}${tile('Billigste der dækker behovet', b ? kr(b.mo * 12) : '–', b ? kr(b.mo) + '/md' : 'mangler priser')}${tile('Forskel', b ? (gain > 0 ? `<span class="st-good">${kr(gain)}</span>` : kr(gain)) : '–', gain > 0 ? 'kan spares pr. år' : 'I har en god pris')}</div>
    ${b && b.unk.length ? `<p class="muted" style="font-size:12.5px">⚠ Pris mangler for ${esc(b.unk.join(', '))} – den er ikke regnet med. Ret prisen under “Streaming I vil have”.</p>` : ''}
    <div class="tover" id="telOver"><div class="thead"><span>Pr. person · kr/md</span><span class="tnum"><span>Nu</span><span>Bedst</span><span>Forskel</span></span></div>
      ${L.map(person).join('')}${shared}
      <div class="ttot"><span class="pn"><b>I alt pr. måned</b><br><span class="muted" style="font-size:12px">pr. år: ${kr(now * 12)} → ${b ? kr(b.mo * 12) : '–'}</span></span><span class="tnum"><span><b>${md(now)}</b></span><span><b>${b ? md(b.mo) : '–'}</b></span><span>${b ? dTag(now, b.mo) : ''}</span></span></div>
      <p class="muted" style="font-size:12px;margin:6px 0 0">Tryk på en person for detaljer og andre muligheder. “Bedst” er den billigste samlede opsætning – ikke nødvendigvis det billigste for hver person alene, fordi musik og streaming kan ligge i en pakke.</p></div>
    <div style="margin:10px 0"><button class="btn small" data-act="telSimGo">🔀 Prøv et skift – se effekten</button></div>
    <details class="fold provbox" id="telOpts"><summary>Andre samlede opsætninger (${opts.length})</summary><div class="plist">${opts.slice(0, 4).map(optRow).join('') + (opts.length > 4 ? `<details class="fold"><summary>Vis ${opts.length - 4} mere</summary>${opts.slice(4).map(optRow).join('')}</details>` : '') || '<p class="muted">Ingen opsætning dækker behovet med de priser, appen kender.</p>'}</div>
      <p class="muted" style="font-size:12px;margin:6px 0 0">Oprettelse fordeles over ${TEL_SETUP_MONTHS} mdr. Kampagnepriser tæller ikke med.</p></details>
    <details class="fold provbox" id="telNeeds"><summary>Streaming I vil have</summary>
      <p class="muted" style="font-size:13px;margin:6px 0">Sæt flueben ved de tjenester, I faktisk bruger. Data og musik pr. person retter du under personen ovenfor.</p>
      <div class="plist">${sv.map(svcRow).join('')}</div>
      <p class="muted" style="font-size:12px;margin:6px 0 0">Musik købt separat: ${kr(telMusikKr())}/md pr. person${+T.musikFamKr ? ' eller ' + kr(+T.musikFamKr) + '/md for et familieabonnement' : ''}. Priserne er normalpriser uden kampagne.</p></details>
    <details class="fold provbox" id="telProvBox"><summary>Abonnementer og tilbud på markedet (${pr.length})</summary>
      <p class="muted" style="font-size:13px;margin:6px 0">Markedspriser, Claude har fundet, og tilbud, I selv har fået. Appen prøver alle kombinationer mod jeres behov.</p>
      <div class="plist">${pr.sort((x, y) => (+x.fee || 0) - (+y.fee || 0)).map(provRow).join('') || '<p class="muted" style="font-size:13px">Ingen endnu.</p>'}</div>
      <p class="muted" style="font-size:12px;margin:6px 0">${mr ? `Markedspriser fundet af Claude på nettet ${esc(dd(mr))} – de er vejledende.` : ''} Tjek binding og behold jeres numre ved et skifte. Hent altid den aktuelle pris, før I skifter.</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn small" data-act="telEdit">+ Tilføj tilbud</button>${telMarketReq() ? `<span class="badge">⏳ Bestilt – Claude finder markedspriser ${esc(readWhen())}</span>` : '<button class="btn small ghost" data-act="telMarket">🔄 Bed Claude opdatere markedspriser</button>'}</div></details></div>`;
}
/* ---------- PRØV ET SKIFT (mobil og streaming) ----------
   Samme idé som på El: vælg abonnement pr. person og hvilke tjenester I vil have, og se effekten. Ændrer intet i budgettet. */
function telSimState(){ if (!S.telSim){ let o = {}; try { o = JSON.parse(store.get('budget.telsim') || '{}') || {}; } catch (e){} S.telSim = o; } return S.telSim; }
const telSimSave = () => store.set('budget.telsim', JSON.stringify(S.telSim || {}));
// Det nuværende abonnement som en “udbyder”: fast del + tilkøb, der kan vælges fra (addons)
function telCur(l){ const ad = l.addons || {}, inc = Array.isArray(l.includes) ? l.includes : l.carry ? telSvc().filter(s => s.need && ad[s.id] == null).map(s => s.id) : [];
  return {id: 'cur', cur: true, cat: 'mobil', name: l.plan || 'Nuværende abonnement', fee: (+l.fee || 0) - sum(Object.values(ad).map(Number)), gb: l.gb, includes: inc.concat(l.musik ? ['musik'] : []), addons: ad}; }
// Valgfrie tjenester fordeles på den billigste måde – med og uden at bruge et valg på musik
function telSimCost(sel, L, need){ const a = telSimCost1(sel, L, need, true), b = telSimCost1(sel, L, need, false); return b.mo < a.mo - .001 ? b : a; }
function telSimCost1(sel, L, need, pickMus){
  const T = S.tel || {}, MK = telMusikKr(), MF = +T.musikFamKr || 0, P = L.map((l, i) => sel[i]), got = {}; let mo = 0, once = 0;
  const lines = L.map((l, i) => { const p = P[i], own = +p.fee || 0; mo += own; if (!p.cur) once += +p.setup || 0; return {id: l.id, who: l.who, p, kr: own, mus: !!l.musik && !telIncl(p, 'musik'), short: !p.cur && !telGbOk(p, l) ? l.gb : p.cur && +p.gb > 0 && +l.gb > +p.gb ? l.gb : 0}; });
  need.forEach(s => { const i = P.findIndex(p => telIncl(p, s.id)); if (i >= 0) got[s.id] = {kr: 0, how: 'med hos ' + L[i].who}; });
  P.forEach((p, i) => { if (!(+p.pick > 0)) return; const pf = p.pickFrom && p.pickFrom.length ? p.pickFrom : null, ad = P.map(x => x.addons);
    const c = need.filter(s => !got[s.id] && (!pf || pf.includes(s.id))).map(s => { const q = telSvcKr(s, ad); return {id: s.id, v: q.unk ? 999 : q.kr}; });
    if (pickMus && lines[i].mus && (!pf || pf.includes('musik'))) c.push({id: 'musik', v: MK});
    c.sort((a, b) => b.v - a.v).slice(0, +p.pick).forEach(x => { if (x.id === 'musik') lines[i].mus = false; else got[x.id] = {kr: 0, how: 'valgt hos ' + L[i].who}; }); });
  need.forEach(s => { if (got[s.id]) return; const q = telSvcKr(s, P.map(x => x.addons)), ai = P.findIndex(x => x.addons && x.addons[s.id] != null); got[s.id] = {kr: q.kr, unk: q.unk, how: ai >= 0 ? 'tilkøb hos ' + L[ai].who : 'købt direkte', buy: true}; mo += q.kr; });
  const ext = lines.filter(x => x.mus).length, mus = ext ? (MF > 0 ? Math.min(ext * MK, MF) : ext * MK) : 0; mo += mus + (+T.extra || 0);
  return {mo, once, lines, got, ext, mus, fam: ext > 0 && MF > 0 && MF < ext * MK, stream: sum(Object.values(got).map(x => x.kr))};
}
function telSimCalc(){
  const L0 = telLines(), now = telNow(); if (!L0.length || !now) return null;
  const s = telSimState(), pr = telProv(), b = B(), G = s.g || {}, MU = s.mu || {}, SV = s.sv || {}, M = s.m || {}, sp = s.p || {};
  const L = L0.map(l => Object.assign({}, l, {gb: G[l.id] != null && G[l.id] !== '' ? +G[l.id] : l.gb, musik: MU[l.id] != null ? !!MU[l.id] : !!l.musik}));
  const on = {}; telSvc().forEach(x => { on[x.id] = SV[x.id] != null ? !!SV[x.id] : !!x.need; }); telSvc().forEach(x => { if (on[x.id] && x.req && x.req in on) on[x.req] = true; });
  const need = telSvc().filter(x => on[x.id]).map(x => Object.assign({}, x, {m: M[x.id] != null ? +M[x.id] : 12}));
  const curs = L0.map(telCur), sel = L.map((l, i) => pr.find(p => p.id === sp[l.id]) || curs[i]);
  const r = telSimCost(sel, L, need), keep = telSimCost(curs, L, need), base = telSimCost(curs, L0, telSvc().filter(x => x.need));
  const list = telOptions({L, need}).map(o => { const ss = L.map(l => pr.find(p => p.id === (o.lines.find(x => x.id === l.id) || {}).pid)); return {o, ss, c: telSimCost(ss, L, need)}; })
    .map(x => Object.assign(x, {mo: x.c.mo + x.c.once / TEL_SETUP_MONTHS})).filter(x => Math.abs(x.mo - keep.mo) >= 1).sort((a, c) => a.mo - c.mo).slice(0, 6);
  const t = new Date(), same = +b.year === t.getFullYear(), from = s.from != null && s.from !== '' ? +s.from : same ? Math.min(11, t.getMonth() + 1) : 0, save = now - r.mo;
  const chg = sel.some(p => !p.cur) || Math.abs(save) >= .5 || L.some((l, i) => !!l.musik !== !!L0[i].musik) || telSvc().some(x => on[x.id] !== !!x.need);
  return {s, L0, L, sel, need, on, M, pr, now, r, keep, base, list, from, save, yrEff: save * (12 - from) - r.once, res: calc(b).res, chg};
}
function telSimOut(x){
  const b = B(), nr = x.res + x.yrEff, sg = v => (v >= 0 ? '+' : '') + kr(v), pay = x.save > 0 && x.r.once > 0 ? Math.ceil(x.r.once / x.save) : 0;
  const line = (n, a, c) => { const d = c - a; return `<div class="prow"><div class="pn">${n}</div><div class="pv"><b>${Math.abs(d) < .5 ? 'uændret' : (d > 0 ? 'stiger ' : 'falder ') + kr(Math.abs(d)) + '/md'}</b></div></div>`; };
  const lost = telSvc().filter(s => s.need && !x.on[s.id]).map(s => s.name), unk = x.need.filter(s => x.r.got[s.id].unk).map(s => s.name), bind = [...new Set(x.sel.filter(p => !p.cur && +p.binding > 0).map(p => `${p.name} ${fmt(p.binding)} mdr`))], sh = x.r.lines.filter(l => l.short);
  const warn = [sh.length ? `For lidt data: ${sh.map(l => `${esc(l.who)} (${l.p.gb ? fmt(l.p.gb) + ' GB' : 'ukendt'} mod ${fmt(l.short)} GB)`).join(', ')}.` : '', unk.length ? `Prisen på ${esc(unk.join(', '))} er ukendt og ikke regnet med – skiftet er altså dyrere end vist, hvis I vil beholde det.` : '', bind.length ? `Binding: ${esc(bind.join(', '))}.` : ''].filter(Boolean);
  const nowS = x.base.lines, same = (ss, i) => x.sel[i].id === ss[i].id;
  return `${x.chg ? `<div class="tiles t3">${tile(x.save >= 0 ? 'Besparelse' : 'Merpris', `<span class="${x.save >= 0 ? 'st-good' : 'st-crit'}">${kr(Math.abs(x.save) * 12)}</span>`, `pr. år · ${kr(Math.abs(x.save))}/md`)}${tile('Engangsudgift', kr(x.r.once), x.r.once ? pay ? `tjent ind på ca. ${pay} mdr.` : 'tjenes ikke ind' : 'ingen kendt')}${tile('Årets resultat ' + esc(b.year), `<span class="${nr < -DEFICIT_LIMIT ? 'st-crit' : 'st-good'}">${sg(nr)}</span>`, `nu ${sg(x.res)} · skift fra ${MONL[x.from]}`)}</div>
    ${warn.length ? `<div class="banner warn" style="margin:12px 0 0">⚠ ${warn.join(' ')}</div>` : ''}
    <h4 style="margin:14px 0 4px;font-size:14px">Sådan flytter pengene sig <span class="hint">${kr(x.now)} → ${kr(x.r.mo)} pr. måned</span></h4>
    <div class="plist">${x.L.map((l, i) => line(`${esc(l.who)}${x.sel[i].cat === 'pakke' || (l.carry && x.sel[i].cur) ? ' <span class="muted" style="font-size:12px">mobil og pakke</span>' : ''}`, nowS[i].kr, x.r.lines[i].kr)).join('')}${line('Streaming ved siden af', x.base.stream, x.r.stream)}${x.r.mus || x.base.mus ? line(`Musik ved siden af${x.r.fam ? ' <span class="muted" style="font-size:12px">familieabonnement</span>' : ''}`, x.base.mus, x.r.mus) : ''}</div>
    <p class="muted" style="font-size:12.5px;margin:6px 0 0">${lost.length ? `I undværer: ${esc(lost.join(', '))}. ` : ''}Intet ændres i budgettet – det er kun en beregning.</p>` : '<p class="muted" style="margin:8px 0">Vælg et andet abonnement, fjern en tjeneste, eller vælg færre måneder for at se effekten.</p>'}
    <h4 style="margin:14px 0 4px;font-size:14px">Billigste opsætninger med de samme valg <span class="hint">pr. år for hele familien</span></h4>
    <div class="plist"><div class="prow cur"><div class="pn"><b>Behold jeres abonnementer</b><br><span class="muted" style="font-size:12px">${Math.abs(x.keep.mo - x.now) < .5 ? 'det I har nu' : 'med valgene ovenfor – I betaler nu ' + kr(x.now * 12)}</span></div><div class="pv"><b>${kr(x.keep.mo * 12)}</b>${x.keep.mo < x.now - .5 ? `<span style="font-size:12px" class="st-good">${kr((x.now - x.keep.mo) * 12)} billigere</span>` : ''}${x.sel.every(p => p.cur) ? '<span class="badge">valgt</span>' : '<button class="btn ghost small" data-act="telSimPick" data-i="cur">Vælg</button>'}</div></div>
    ${x.list.map((o, i) => { const u = x.need.filter(s => o.c.got[s.id].unk).map(s => s.name), by = {}; o.ss.forEach((p, k) => (by[p.name] = by[p.name] || []).push(x.L[k].who)); const buy = x.need.filter(s => o.c.got[s.id].buy && !o.c.got[s.id].unk).map(s => s.name);
      return `<div class="prow"><div class="pn">${Object.entries(by).map(([n, w]) => `<b>${esc(n)}</b> <span class="muted" style="font-size:12px">${esc(w.join(', '))}</span>`).join('<br>')}${buy.length || o.c.ext ? `<br><span class="muted" style="font-size:12px">ved siden af: ${esc(buy.concat(o.c.ext ? [o.c.fam ? 'musik (familie)' : 'musik × ' + o.c.ext] : []).join(', '))}</span>` : ''}${u.length ? `<br><span class="st-warn" style="font-size:12px">uden pris på ${esc(u.join(', '))}</span>` : ''}</div><div class="pv"><b>${kr(o.mo * 12)}</b><span style="font-size:12px">${o.mo < x.now ? `<span class="st-good">${kr((x.now - o.mo) * 12)} billigere</span>` : `<span class="muted">${kr((o.mo - x.now) * 12)} dyrere</span>`}</span>${o.ss.every((p, k) => same(o.ss, k)) ? '<span class="badge">valgt</span>' : `<button class="btn ghost small" data-act="telSimPick" data-i="${esc(x.L.map((l, k) => l.id + ':' + o.ss[k].id).join('|'))}">Vælg</button>`}</div></div>`; }).join('') || '<p class="muted" style="font-size:13px">Ingen andre opsætninger på listen dækker jeres data-behov.</p>'}</div>`;
}
function telSimCard(){
  const x = telSimCalc(); if (!x) return ''; const b = B(), T = S.tel || {};
  const opt = (v, t, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(t)}</option>`, lbl = p => `${p.name} – ${fmt(Math.round(+p.fee || 0))} kr`, grp = (t, c) => { const a = x.pr.filter(p => (p.cat === 'pakke') === c).sort((p, q) => (+p.fee || 0) - (+q.fee || 0)); return a.length ? `<optgroup label="${t}">${a.map(p => '%' + p.id + '%').join('')}</optgroup>` : ''; };
  const tpl = grp('Kun mobil', false) + grp('Mobil + streaming', true), optsFor = i => tpl.replace(/%([^%]+)%/g, (m, id) => { const p = x.pr.find(q => q.id === id); return p ? opt(id, lbl(p), x.sel[i].id === id) : ''; });
  const person = (l, i) => `<div class="box" style="margin:8px 0 0"><label class="field">${esc(l.who)}<select class="inp" data-tsim="p:${esc(l.id)}">${opt('cur', `Nu: ${l.plan || 'nuværende'} – ${fmt(Math.round(+x.L0[i].fee || 0))} kr`, x.sel[i].cur)}${optsFor(i)}</select></label>
      <div class="inline" style="gap:16px;margin-top:8px;flex-wrap:wrap"><label style="display:inline-flex;gap:8px;align-items:center;font-size:13.5px">Bruger <input class="inp num" data-tsim="g:${esc(l.id)}" inputmode="decimal" style="width:76px" value="${l.gb == null ? '' : l.gb}"> GB/md</label><label style="display:inline-flex;gap:8px;align-items:center;font-size:13.5px;min-height:36px"><input type="checkbox" data-tsim="mu:${esc(l.id)}"${l.musik ? ' checked' : ''}> Musik</label></div></div>`;
  const svc = s => { const on = x.on[s.id], g = x.r.got[s.id], m = x.M[s.id] != null ? +x.M[s.id] : 12, lock = on && telSvc().some(q => q.req === s.id && x.on[q.id]);
    return `<div class="prow"><div class="pn"><label style="display:inline-flex;gap:8px;align-items:center;min-height:32px;cursor:pointer"><input type="checkbox" data-tsim="s:${esc(s.id)}"${on ? ' checked' : ''}${lock ? ' disabled' : ''}> <b>${esc(s.name)}</b></label><br><span class="muted" style="font-size:12px">${on ? g.unk ? 'pris ukendt' : g.how + (g.buy ? ` · ${kr(g.kr * 12)}/år` : '') : 'fravalgt'}${lock ? ' · kræves til sport' : ''}</span></div><div class="pv">${on && g.buy && !g.unk ? `<select class="inp" style="width:auto;min-width:112px" aria-label="Måneder om året med ${esc(s.name)}" data-tsim="m:${esc(s.id)}">${[12, 9, 6, 4, 3, 2, 1].map(v => opt(v, v === 12 ? 'hele året' : v + ' mdr/år', v === m)).join('')}</select>` : ''}</div></div>`; };
  return `<div class="card" id="telSimCard"><h2>Prøv et skift <span class="hint">effekt af nye abonnementer eller færre tjenester</span></h2>
    <h4 style="margin:4px 0 0;font-size:14px">Mobil pr. person</h4>${x.L.map(person).join('')}
    <p class="muted" style="font-size:12.5px;margin:6px 0 0">Data står som det, I har i dag. Skriv det, I faktisk bruger (se Mit Telmore eller telefonen), så kommer de billigere abonnementer med.</p>
    <h4 style="margin:16px 0 4px;font-size:14px">Streaming for hele familien</h4><div class="plist">${telSvc().map(svc).join('')}</div>
    <div class="row2" style="margin-top:12px"><label class="field">Skift fra<select class="inp" data-tsim="from">${MONL.map((m, i) => opt(i, m + ' ' + b.year, i === x.from)).join('')}</select></label><div class="field" style="justify-content:flex-end"><button class="btn small ghost" data-act="telSimReset">Nulstil til det I har nu</button></div></div>
    <div id="telSimOut" style="margin-top:14px">${telSimOut(x)}</div>
    <p class="muted" style="font-size:12px;margin:10px 0 0">${T.marketRun ? `Markedspriser fra ${esc(dkDate(String(T.marketRun).slice(0, 10)))} er vejledende. ` : ''}Tjek pris, binding og udvalg hos selskabet, før I skifter.</p></div>`;
}
document.addEventListener('change', e => { const d = e.target && e.target.dataset && e.target.dataset.tsim; if (!d) return;
  const s = telSimState(), i = d.indexOf(':'), k = i < 0 ? d : d.slice(0, i), id = i < 0 ? '' : d.slice(i + 1), part = {p: 'p', g: 'g', mu: 'mu', s: 'sv', m: 'm'}[k];
  const v = e.target.type === 'checkbox' ? e.target.checked : k === 'p' ? e.target.value : k === 'g' ? (e.target.value.trim() === '' ? '' : parseNum(e.target.value)) : +e.target.value;
  if (part) s[part] = Object.assign({}, s[part], {[id]: v}); else s.from = v; telSimSave(); telSimDraw(); const el = document.querySelector(`[data-tsim="${d}"]`); if (el) el.focus({preventScroll: true}); });
function telSimDraw(){ const c = $('#telSimCard'); if (c) c.outerHTML = telSimCard(); }
const saveTel = () => queueSave('settings/telecom', () => S.tel, 400);
const telReopen = ids => setTimeout(() => ids.forEach(i => { const b = $('#' + i); if (b) b.open = true; }), 50);
const telOpen = () => [...document.querySelectorAll('#telCard details[open]')].map(b => b.id).filter(Boolean);
function telPut(part, id, rec){ S.tel = Object.assign({lines: {}}, S.tel); S.tel[part] = Object.assign({}, S.tel[part], {[id]: rec}); saveTel(); }
function telLineModal(id){
  const l = Object.assign({}, ((S.tel || {}).lines || {})[id]), op = telOpen();
  openModal(`<h2>${esc(l.who || 'Abonnement')}</h2>
    <label class="field">Nuværende abonnement<input class="inp" id="tl-plan" value="${esc(l.plan || '')}"></label>
    <div class="row2" style="margin-top:10px"><label class="field">Pris nu (kr/md)<input class="inp num" id="tl-fee" inputmode="decimal" value="${l.fee == null ? '' : String(l.fee).replace('.', ',')}"><small class="muted">alt på abonnementet</small></label>
    <label class="field">Data-behov (GB/md)<input class="inp num" id="tl-gb" inputmode="decimal" value="${l.gb == null ? '' : l.gb}"><small class="muted">hvad personen faktisk bruger</small></label></div>
    <label class="field" style="margin-top:10px;flex-direction:row;gap:8px;align-items:center"><input type="checkbox" id="tl-musik"${l.musik ? ' checked' : ''}> Skal have musik (fx Spotify)</label>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="tlSave">Gem</button></div>`, () => {
    MODAL_ACTS = { tlSave(){ const n = k => { const t = $('#tl-' + k).value.trim(); return t === '' ? null : parseNum(t); };
      telPut('lines', id, Object.assign(l, {plan: $('#tl-plan').value.trim(), fee: n('fee'), gb: n('gb'), musik: $('#tl-musik').checked, by: 'app'})); closeModal(); render(); telReopen(op.concat('telP-' + id)); toast('Gemt'); } };
  });
}
function telSvcModal(id){
  const s = Object.assign({}, ((S.tel || {}).svc || {})[id]), op = telOpen();
  openModal(`<h2>${esc(s.name || 'Tjeneste')}</h2>
    <div class="row2"><label class="field">Pris købt direkte (kr/md)<input class="inp num" id="ts-kr" inputmode="decimal" value="${s.kr == null ? '' : String(s.kr).replace('.', ',')}"><small class="muted">den variant I vil have</small></label>
    <label class="field">Note<input class="inp" id="ts-note" value="${esc(s.note || '')}" placeholder="fx Standard uden reklamer"></label></div>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="tsSave">Gem</button></div>`, () => {
    MODAL_ACTS = { tsSave(){ const t = $('#ts-kr').value.trim(); telPut('svc', id, Object.assign(s, {kr: t === '' ? null : parseNum(t), note: $('#ts-note').value.trim(), by: 'app'})); closeModal(); render(); telReopen(op.concat('telNeeds')); toast('Gemt'); } };
  });
}
function telModal(id){
  const isNew = !id, p = isNew ? {kind: 'tilbud', cat: 'mobil', includes: []} : Object.assign({}, ((S.tel || {}).providers || {})[id]), op = telOpen();
  const v = x => x == null || x === '' ? '' : String(x).replace('.', ',');
  const f = (k, l, h) => `<label class="field">${l}<input class="inp num" id="tp-${k}" inputmode="decimal" value="${v(p[k])}">${h ? `<small class="muted">${h}</small>` : ''}</label>`;
  const svOpts = telSvc().concat([{id: 'musik', name: 'Musik'}]);
  openModal(`<h2>${isNew ? 'Tilføj tilbud' : esc(p.name || 'Abonnement')}</h2><p class="muted" style="margin:0 0 10px">Normalpris pr. måned – en kampagnepris kan skrives i noten.</p>
    <div class="row2"><label class="field">Selskab / abonnement<input class="inp" id="tp-name" value="${esc(p.name || '')}" placeholder="fx Selskab X 300 GB"></label>
    <label class="field">Type<select class="inp" id="tp-kind"><option value="tilbud"${p.kind !== 'marked' ? ' selected' : ''}>Mit tilbud</option><option value="marked"${p.kind === 'marked' ? ' selected' : ''}>Markedspris</option></select></label></div>
    <label class="field" style="margin-top:10px">Hvad er det<select class="inp" id="tp-cat"><option value="mobil"${p.cat !== 'pakke' ? ' selected' : ''}>Kun mobil (evt. med musik)</option><option value="pakke"${p.cat === 'pakke' ? ' selected' : ''}>Mobil med streamingtjenester</option></select></label>
    <div class="row2" style="margin-top:10px">${f('fee', 'Pris (kr/md)')}${f('gb', 'Data (GB/md)', 'tom = fri data')}</div>
    <div class="row2" style="margin-top:10px">${f('pick', 'Antal valgfrie tjenester', 'fx “vælg 3”')}${f('binding', 'Binding (måneder)')}</div>
    <label class="field" style="margin-top:10px;max-width:260px">Oprettelse (kr, engang)<input class="inp num" id="tp-setup" inputmode="decimal" value="${v(p.setup)}"></label>
    <fieldset style="margin-top:10px;border:1px solid var(--line);border-radius:10px;padding:8px 10px"><legend style="font-size:13px">Faste tjenester, der er med</legend>${svOpts.map(s => `<label style="display:inline-flex;gap:4px;margin:2px 10px 2px 0;font-size:13.5px"><input type="checkbox" class="tp-inc" value="${esc(s.id)}"${(p.includes || []).includes(s.id) ? ' checked' : ''}>${esc(s.name)}</label>`).join('')}</fieldset>
    <label class="field" style="margin-top:10px">Note<input class="inp" id="tp-note" value="${esc(p.note || '')}"></label>
    <label class="field" style="margin-top:10px">Kilde<input class="inp" id="tp-src" value="${esc(p.src || '')}" placeholder="fx link eller 'tilbud i butikken'"></label>
    ${isNew ? '<p class="muted" style="font-size:12.5px;margin:10px 0 0">Når tilbuddet er gemt, kan du – hvis du vil – vedhæfte det, så Claude læser priserne.</p>'
      : `<details class="fold" style="margin-top:12px"${nDocsOf(telLid(id)) ? ' open' : ''}><summary>📎 Vedhæft tilbuddet (valgfrit)</summary><p class="muted" style="font-size:12.5px;margin:6px 0">Kun hvis du selv vælger det: Claude læser priserne ${esc(readWhen())} og retter felterne ovenfor.</p>${docsHtml(telLid(id))}</details>`}
    <div class="acts">${isNew ? '' : '<button class="btn danger" data-act="tpDel">Fjern</button>'}<span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="tpSave">Gem</button></div>`, () => {
    MODAL_ACTS = {
      tpSave(){ const name = $('#tp-name').value.trim(); if (!name){ toast('Skriv selskabets navn'); return; }
        const n = k => { const t = $('#tp-' + k).value.trim(); return t === '' ? null : parseNum(t); };
        const nid = id || uid(), rec = Object.assign({}, p, {name, kind: $('#tp-kind').value, cat: $('#tp-cat').value, fee: n('fee'), gb: n('gb'), pick: n('pick'), binding: n('binding'), setup: n('setup'),
          includes: [...document.querySelectorAll('.tp-inc:checked')].map(x => x.value), note: $('#tp-note').value.trim(), src: $('#tp-src').value.trim(), date: todayStr()});
        rec.gbFree = rec.gb == null;
        telPut('providers', nid, rec); render(); if (isNew && rec.kind === 'tilbud'){ telModal(nid); toast('Gemt – du kan nu vedhæfte tilbuddet, hvis du vil'); } else { closeModal(); toast('Gemt'); } telReopen(op.concat('telProvBox')); },
      tpDel(){ S.tel = Object.assign({lines: {}}, S.tel); const pr = Object.assign({}, S.tel.providers);
        if (pr[id] && pr[id].kind === 'marked') pr[id] = Object.assign({}, pr[id], {hidden: true}); else delete pr[id];
        S.tel.providers = pr; saveTel(); closeModal(); render(); telReopen(op.concat('telProvBox')); toast('Fjernet fra listen'); }
    };
  });
}

/* ---------- Forslag fra Claudes opgaver (settings/tips) ---------- */
function tipItems(){
  const it = ((S.tips || {}).items) || {};
  return Object.entries(it).filter(([, t]) => t && t.title && !t.hidden).map(([id, t]) => ({id: 'tip:' + id, icon: String(t.icon || '💡').slice(0, 4), title: String(t.title), text: md(String(t.text || '')).replace(/<p>/g, '<span style="display:block;margin-bottom:4px">').replace(/<\/p>/g, '</span>') + (t.date ? `<span class="muted" style="display:block;font-size:12px;margin-top:4px">Fundet af Claude ${esc(dkDate(t.date))}${t.src ? ' · ' + esc(t.src) : ''}</span>` : ''), pot: +t.pot > 0 ? Math.round(+t.pot) : null}));
}
function vSavings(){
  const b = B(), items = analyze(b), t = svTotals(items);
  const manual = Object.entries(S.sv.items).filter(([id]) => id.startsWith('manual:'));
  let h = `<h1>Besparelser</h1><p class="sub">Prisstigninger, overlap og muligheder – og jeres lån og formue.</p>`;
  let f = `<div class="tiles t3 mini">
    ${tile('Åbne forslag', t.open, 'til gennemgang')}
    ${tile('Målbart potentiale', kr(t.pot), 'pr. år' + (t.rise ? ` · dertil ${kr(t.rise)} i prisstigninger at tjekke` : ' · kun forslag med beløb'))}
    ${tile('Realiseret', `<span data-sv="real">${kr(t.real)}</span>`, 'pr. år · fra gennemførte')}
  </div>`;
  const all = items.concat(manual.map(([id, st]) => ({id, icon: '✍', title: st.title, text: st.text || '', pot: st.pot || null, manual: true})));
  const closed = it => ['gennemfoert', 'droppet'].includes((S.sv.items[it.id] || {}).status), op = all.filter(it => !closed(it)), cl = all.filter(closed);
  const SHOW = 6, opMore = op.length - SHOW;
  f += `<div class="card" id="svCard"><h2>Forslag til ${esc(S.year)}${cl.length ? ` <span class="hint">${op.length} åbne</span>` : ''}</h2>${op.slice(0, SHOW).map(it => svRow(it)).join('') || '<p class="muted">Ingen åbne forslag lige nu – flot!</p>'}
    ${opMore > 0 ? `<details class="fold sv-more"><summary>Vis ${opMore} mere</summary>${op.slice(SHOW).map(it => svRow(it)).join('')}</details>` : ''}
    ${cl.length ? `<details class="fold" style="margin-top:10px"><summary>Gennemførte og ikke relevante (${cl.length})</summary>${cl.map(it => svRow(it)).join('')}</details>` : ''}
    <div style="padding-top:12px"><button class="btn small" data-act="addSv">+ Tilføj egen besparelse</button></div></div>`;
  if (S.sample){
    f += `<div class="card"><h2>Spørg Claude <span class="hint">personlig gennemgang af hele budgettet</span></h2>
      <p class="muted" style="margin:0 0 10px">Claude får jeres budgettal (ingen navne eller adresser) og foreslår konkrete besparelser ud over dem ovenfor.</p>
      <button class="btn primary" data-act="ai" ${S.aiBusy ? 'disabled' : ''}>${S.aiBusy ? 'Tænker…' : S.ai ? 'Spørg igen' : 'Få Claudes forslag'}</button>
      <div class="ai" id="aiOut" style="margin-top:12px">${S.ai ? md(S.ai) : ''}</div></div>`;
  }
  let la = 0; try { la = (loanState().act ? 1 : 0) + (bankBrief().due ? 1 : 0); } catch (e){}
  let tg = 0; try { const tb = telBest(); tg = tb && tb.gain >= 600 ? 1 : 0; } catch (e){}
  const SEG = [['f', 'Forslag', op.length || ''], ['t', 'Mobil', tg || ''], ['l', 'Lån og bank', la || ''], ['m', 'Formue']];
  return h + segBar('spar', SEG, 'Besparelser') + segPanel('spar', SEG, 'f', f) + segPanel('spar', SEG, 't', telCard() + telSimCard()) + segPanel('spar', SEG, 'l', loanCard() + bankCard()) + segPanel('spar', SEG, 'm', wealthCard());
}
function svText(t){
  const plain = String(t || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  if (plain.length <= 170) return `<p>${t}</p>`;
  const m = plain.match(/^.{25,170}?[.!?](?=\s|$)/), first = m ? m[0] : plain.slice(0, 140).replace(/\s\S*$/, '') + ' …';
  return `<p>${esc(first)}</p><details class="fold more"><summary>Læs mere</summary><div class="svfull">${t}</div></details>`;
}
function svRow(it){
  const st = S.sv.items[it.id] || {status: 'ny', realized: 0};
  const ctl = `<div class="ctl"><select data-svs="${esc(it.id)}" aria-label="Status">${STATUSES.map(([k, n]) => `<option value="${k}" ${st.status === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      ${st.status === 'gennemfoert' ? `<label class="muted" style="font-size:13px">Sparet pr. år <input class="num" inputmode="decimal" data-svr="${esc(it.id)}" value="${kr0(st.realized)}" placeholder="0"></label>` : ''}
      ${it.act ? `<a class="btn small" href="#${it.act === 'forsikringer' ? 'forsikringer/quoteCard' : it.act}">Indhent tilbud →</a>` : ''}${it.raise ? '<button class="btn small primary" data-act="applyRaise">Forhøj overførsel</button>' : ''}
      ${it.manual ? `<button class="btn ghost small danger" data-act="delSv" data-id="${esc(it.id)}">Slet</button>` : ''}</div>`;
  if (isMob()) return `<details class="svm ${st.status === 'gennemfoert' || st.status === 'droppet' ? 'done' : ''}"><summary><span class="ic" aria-hidden="true">${it.icon}</span><span class="st"><b>${esc(it.title)}</b>${it.pot || st.status !== 'ny' ? `<small>${[it.pot ? `${it.rise ? '+' : ''}${kr(it.pot)}/år${it.rise ? ' dyrere' : ''}` : '', st.status !== 'ny' ? (STATUSES.find(x => x[0] === st.status) || ['', ''])[1] : ''].filter(Boolean).join(' · ')}</small>` : ''}</span></summary><div class="svb"><div class="svfull">${it.text || ''}</div>${ctl}</div></details>`;
  return `<div class="sv ${st.status === 'gennemfoert' || st.status === 'droppet' ? 'done' : ''}"><div class="ic" aria-hidden="true">${it.icon}</div><div class="bd">
    <div class="tt"><b>${esc(it.title)}</b>${it.pot ? `<span class="badge${it.rise ? '' : ' acc'}">${it.rise ? '+' : ''}${kr(it.pot)}/år${it.rise ? ' dyrere' : ''}</span>` : ''}${st.status === 'gennemfoert' ? '<span class="badge good">✓ Gennemført</span>' : ''}</div>
    ${svText(it.text)}
    ${ctl}</div></div>`;
}
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.svs){ const it = svItem(t.dataset.svs); it.status = t.value; if (t.value === 'gennemfoert' && !it.realized){ const found = analyze(B()).find(x => x.id === t.dataset.svs); if (found && found.pot) it.realized = found.pot; else if (S.sv.items[t.dataset.svs]?.pot) it.realized = S.sv.items[t.dataset.svs].pot; } it.updated = new Date().toISOString().slice(0, 10); saveSv(); render(); }
  if (t.dataset.freed){ const hit = findLineIn(B(), t.dataset.freed); if (hit){ t.value ? hit.l.freedTo = t.value : delete hit.l.freedTo; propagateEnd(hit.l); saveYear(); render(); toast(t.value ? 'Plan gemt – bruges i budgettet, når betalingen slutter' : 'Plan fjernet'); } }
  if (t.dataset.carx !== undefined){ store.set('car.extra', String(Math.max(0, parseNum(t.value)))); render(); return; }
  if (t.id === 'yearSel'){ S.year = t.value; store.set('budget.year', S.year); S.ai = null; S.recMonth = null; render(); }
  if (t.id === 'fileIn' && t.files[0]){ importExcel(t.files[0]); t.value = ''; }
  if (t.id === 'backupIn' && t.files[0]){ importBackup(t.files[0]); t.value = ''; }
  if (t.id === 'csvIn' && t.files[0]){ importStatement(t.files[0]); t.value = ''; }
  if (t.id === 'shotIn' && !t.files.length) shotBack();
  if (t.id === 'shotIn' && t.files.length){ importShots([...t.files]); t.value = ''; }
  if (t.dataset.pbank != null){ const m = +t.dataset.pbank, y = m === 0 ? String(+S.year - 1) : S.year, pb = S.years[y], pm = m === 0 ? 11 : m - 1, v = parseAmtDk(t.value);
    if (pb){ pb.bank = pb.bank || {}; if (t.value.trim() === '') delete pb.bank[pm]; else if (isFinite(v)) pb.bank[pm] = whole(v); saveYear(y); render(); } }
  if (t.dataset && t.dataset.docup && t.files[0]){ uploadDoc(t.dataset.docup, t.files[0], t.dataset.who || '', t.dataset.kind || ''); t.value = ''; }
  if (t.dataset.im !== undefined){ const lid = t.dataset.im; const m = S.ins.lines[lid] || (S.ins.lines[lid] = {}); m[t.dataset.k] = t.value; saveIns(); }
});
function md(s){
  const lines = esc(s).split('\n'); let out = '', inList = false;
  for (let ln of lines){
    ln = ln.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    const li = ln.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)/);
    if (li){ if (!inList){ out += '<ul>'; inList = true; } out += `<li>${li[1]}</li>`; continue; }
    if (inList){ out += '</ul>'; inList = false; }
    if (/^#+\s/.test(ln)) out += `<p><b>${ln.replace(/^#+\s/, '')}</b></p>`; else if (ln.trim()) out += `<p>${ln}</p>`;
  }
  return out + (inList ? '</ul>' : '');
}
function anonName(n){ const subs = [...adults().filter(x => !/^Person \d$/.test(x)).map((x, i) => [x, 'Person ' + 'AB'[i]]), ...(S.hh.children || []).map((k, i) => [String(k.name || '').split(/\s+/)[0], 'Barn ' + (i + 1)])].filter(([x]) => x && x.length > 1);
  let out = String(n); for (const [x, r] of subs) out = out.replace(new RegExp('(?<!\\p{L})' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?!\\p{L})', 'giu'), r); return out; }
async function askClaude(){
  if (!S.sample || S.aiBusy) return;
  const b = B(), c = calc(b);
  const data = b.categories.map(cat => `## ${cat.name} (${TYPES[cat.type]})\n` + cat.lines.filter(l => sum(l.amounts)).map(l => `- ${anonName(l.name)}: ${fmt(sum(l.amounts))} kr/år [${l.amounts.map(v => fmt(v)).join(', ')}]`).join('\n')).join('\n');
  const known = analyze(b).map(x => x.title).join('; ');
  const prompt = `Du er en erfaren dansk privatøkonomisk rådgiver. Herunder er en dansk families budget for ${S.year} (to voksne, to børn, hus med realkreditlån, to biler). Beløb i kr. Tallene i [ ] er jan–dec.\n\nÅrets indtægter: ${fmt(c.incT)} kr, udgifter: ${fmt(c.expT)} kr, resultat: ${fmt(c.res)} kr, startsaldo ${fmt(c.start[0])} kr, saldo ultimo december ${fmt(c.endBal)} kr. Der er kassekredit, så minus i enkelte måneder er OK – målet er at årets resultat går i 0 (startsaldoen er buffer).\n\n${data}\n\nAppen har allerede foreslået: ${known}.\n\nGiv 6-8 NYE, konkrete og prioriterede forslag til at spare penge eller få mere ud af pengene (skat/fradrag, opsparing, lån, forbrug, aftaler). For hvert forslag: en fed overskrift, 1-3 sætninger, og et realistisk estimat i kr/år hvis muligt. Skriv på dansk som punktliste. Vær ærlig om usikkerhed og sig hvad de skal tjekke. Ingen indledning eller afslutning.`;
  S.aiBusy = true; S.ai = ''; render();
  try {
    const r = await S.sample(prompt, {modelTier: 'default', onText: ({text}) => { S.ai = text; const o = $('#aiOut'); if (o) o.innerHTML = md(text); }});
    S.ai = r.text;
  } catch (e){
    if (e && e.code === 'not_granted'){ S.sample = null; S.ai = null; }
    else S.ai = e && e.code === 'rate_limited' ? 'Claude har travlt lige nu – prøv igen om lidt.' : 'Kunne ikke hente forslag lige nu.';
  }
  S.aiBusy = false; render();
}

/* ---------- INSURANCE ---------- */
function nextPrice(l, year){
  if (l.next && l.next.val != null && l.next.val !== '' && (!year || +l.next.year === +year)) return {monthly: l.next.kind === 'pct' ? Math.round(info(l).last * (1 + +l.next.val / 100)) : +l.next.val, year: +l.next.year, src: 'kendt', from: +l.next.from || 1};
  const m = (S.ins.lines || {})[l.id] || {};
  if (m.nextPrice && (!year || +m.nextYear === +year)) return {monthly: +m.nextPrice, year: +m.nextYear || null, src: 'police'};
  const mt = String(l.note || '').match(/(?:pr\.?|fra|per)\s*(?:\d{1,2}\s*[\/.]\s*\d{1,2}\s*[\/.]?\s*)?(\d{4})\s*:?\s*(?:kr\.?\s*)?(\d[\d.]*(?:,\d+)?)/i);
  if (mt && (!year || +mt[1] === +year)) return {monthly: parseNum(mt[2]), year: +mt[1], src: 'note'};
  return null;
}
const insLike = (l, c) => c.type !== 'income' && (l.isIns != null ? !!l.isIns : /syge?sikring danmark|sygeforsikring/i.test(l.name || ''));
function insLines(b){ return allLines(b, (l, c) => c.type === 'insurance' || insLike(l, c)); }
function insPrice(l){ const i = info(l), np = nextPrice(l);
  const monthlyNow = i.nz.length === 12 || (i.nz.length >= 2 && i.nz[i.nz.length - 1] === i.nz[i.nz.length - 2] && i.nz[i.nz.length - 1] < i.base);
  const nowY = np ? np.monthly * (monthlyNow || i.nz.length >= 10 || (i.nz.length >= 2 && l.amounts[11] && l.amounts[10]) ? 12 : Math.max(1, i.nz.length)) : i.last * i.nz.length;
  // kun et rigtigt prisskift (a…a → b…b) giver en "ny pris"; uregelmæssige beløb (fx sygeforsikring i rater) eller et engangsbeløb i første måned (årlig afgift) bruger budgettets total
  if (!np){ const seg = []; i.nz.forEach(v => { if (!seg.length || seg[seg.length - 1].v !== v) seg.push({v, n: 1}); else seg[seg.length - 1].n++; });
    const step = seg.length === 2 && seg[0].n >= 2 && !(seg[1].n === 1 && !isRec(B(), 11)); // et budgetteret ekstra beløb i december er årlige afgifter, ikke en ny pris
    if (seg.length > 1 && !step) return {budget: i.total, now: Math.round(i.total), last: i.last, n: i.nz.length, next: null, change: 0}; }
  return {budget: i.total, now: Math.round(nowY), last: np ? np.monthly : i.last, n: i.nz.length, next: np, change: i.base ? ((np ? np.monthly : i.last) / i.base - 1) * 100 : 0}; }
const INSEG = [['p', 'Policer'], ['t', 'Tilbud'], ['d', 'Dækninger']];
function vInsurance(){
  const b = B(), L = insLines(b);
  const tot = sum(L.map(x => sum(x.l.amounts))), totNow = sum(L.map(x => insPrice(x.l).now));
  const quotes = Object.values(S.quotes).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const qYear = q => q.yearly + (+q.monthlyFee || 0) * 12;
  const best = {}; quotes.forEach(q => { if (q.status !== 'afvist' && q.monthly !== 'nej' && (!best[q.lineId] || qYear(q) < qYear(best[q.lineId]))) best[q.lineId] = q; });
  let potential = 0; L.forEach(({l}) => { const q = best[l.id]; if (q){ const d = insPrice(l).now - q.yearly; if (d > 0 && q.status !== 'valgt') potential += d; } });
  const polTbl = X => `<div class="tscroll"><table class="t ins"><thead><tr><th>Forsikring</th><th>Budget ${esc(S.year)}</th><th>Ny årspris</th><th>Pr. md.</th><th>Ændring</th><th>Bedste tilbud</th><th></th></tr></thead><tbody>
  ${X.map(({l}) => { const p = insPrice(l), m = S.ins.lines[l.id] || {}, q = best[l.id];
    const d = q ? p.now - q.yearly : 0;
    return `<tr><td><b>${esc(l.name)}</b><span class="p">${esc(m.provider || 'Selskab ikke angivet')}${m.renewal ? ' · hovedforfald ' + MONL[+m.renewal - 1] : ''}${monthlyIssue(l) ? ' · <span class="st-crit">⚠ ' + esc(payTerms(l).t) + ' betaling – skal være månedlig</span>' : !needsMonthly(l) ? ' · via ' + VIA[viaOf(l)].toLowerCase() : ''}</span><span class="p mob"><b>${fmt(p.now)} kr/år</b>${p.next ? ' fra ' + (p.next.year || 'næste år') + ' · ' + fmt(p.next.monthly) + ' kr/md' : ' · budget ' + fmt(p.budget)}${Math.abs(p.change) >= 0.5 && p.n >= 4 ? ' · ' + (p.change > 0 ? '▲ ' : '▼ ') + pct(p.change) : ''}${q ? ' · tilbud ' + fmt(q.yearly) + ' (' + esc(q.company) + ')' : ''}</span></td>
      <td class="num">${fmt(p.budget)}</td><td class="num">${fmt(p.now)}${p.next ? `<span class="p">fra ${p.next.year || 'næste år'}</span>` : ''}</td><td class="num">${p.next ? fmt(p.next.monthly) : '–'}</td><td class="num">${Math.abs(p.change) >= 0.5 && p.n >= 4 ? (p.change > 0 ? '▲ ' : '▼ ') + pct(p.change) : '–'}</td>
      <td class="num">${q ? fmt(q.yearly) + `<span class="p">${esc(q.company)}${d > 0 ? ' · spar ' + fmt(d) : ''}</span>` : '<span class="muted">–</span>'}</td>
      <td><button class="btn small" data-act="insEdit" data-l="${l.id}">Detaljer</button></td></tr>`; }).join('')}
  </tbody></table></div>`;
  const rs = reviewState(), due = !!(rs && rs.isDue), bankL = L.filter(({l}) => viaOf(l) === 'bank'), ownL = L.filter(({l}) => viaOf(l) !== 'bank');
  let h = (due ? reviewCard() : '') + `
  <div class="tiles t3 mini">
    ${tile('Forsikringer i ' + esc(S.year), kr(tot), L.length + ' policer')}
    ${tile(L.some(x => insPrice(x.l).next) ? 'Ny årspris' + (L.map(x => insPrice(x.l).next).find(Boolean)?.year ? ' ' + L.map(x => insPrice(x.l).next).find(Boolean).year : '') : 'Årspris efter seneste stigning', kr(totNow), (totNow - tot >= 0 ? '+' : '') + kr(totNow - tot) + ' vs. budget')}
    ${tile('Mulig besparelse fra tilbud', kr(potential), quotes.length + ' tilbud registreret')}
  </div>
  <div class="card"><div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap"><h2 style="margin:0;flex:1;min-width:150px">Jeres policer ${stBadge(L.filter(({l}) => monthlyIssue(l)).length, 'ikke månedlig', 'Månedlig betaling')}</h2><button class="btn small primary" data-act="policy">+ Ny / skift forsikring</button></div>${polTbl(ownL)}
  ${bankL.length ? `<details class="fold" style="margin-top:12px"><summary>Via banken – krav til jeres lån <span class="badge">${bankL.length} · ${kr(sum(bankL.map(x => insPrice(x.l).now)))}/år</span></summary>${polTbl(bankL)}</details>` : ''}</div>` + (due ? '' : reviewCard());
  h = segPanel('ins', INSEG, 'p', h); const hp = h; h = '';
  // request generator
  h += `<div class="card" id="quoteCard"><h2>Indhent tilbud</h2>
    <p class="muted" style="margin:0 0 10px">Vælg forsikringer, udfyld oplysninger én gang (gemmes), og kopiér den færdige forespørgsel til selskabernes tilbudsformular eller mail.</p>
    <details class="fold" ${store.get('ins.open') === '1' ? 'open' : ''} id="genFold"><summary>1 · Vælg forsikringer</summary><div style="padding:8px 0 4px;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:2px 14px">
      ${L.filter(({l}) => viaOf(l) !== 'bank').map(({l}) => `<label class="chk"><input type="checkbox" data-qsel="${l.id}" ${isSel(l) ? 'checked' : ''}><span>${esc(l.name)} <span class="muted">${fmt(insPrice(l).now)} kr</span></span></label>`).join('')}
    </div></details>
    <details class="fold" style="margin-top:10px"><summary>2 · Jeres oplysninger</summary><div style="padding:10px 0">
      <div class="row2">${hhField('names', 'Navne', 'Fx Anna og Peter …')}${hhField('phone', 'Telefon', '')}</div>
      <div class="row2" style="margin-top:8px">${hhField('address', 'Adresse', 'Vej 1, 1234 By')}${hhField('birth', 'Fødselsår (begge)', 'fx 1980 og 1982')}</div>
      <div class="row2" style="margin-top:8px">${hhField('union', 'Fagforening / medlemskaber', 'fx DSR, Samvirke')}${hhField('current', 'Nuværende selskab', '')}</div>
      <h4 style="margin:14px 0 6px;font-size:13px">Hus og indbo</h4>
      <div class="row3">${hhField('houseType', 'Boligtype', 'Parcelhus')}${hhField('area', 'Boligareal m²', '')}${hhField('built', 'Opførelsesår', '')}${hhField('roof', 'Tagtype', 'tegl/eternit/stråtag')}${hhField('basement', 'Kælder m²', '')}${hhField('contents', 'Indbosum (kr)', '')}</div>
      <h4 style="margin:14px 0 6px;font-size:13px">Biler</h4>
      <div class="row3">${hhField('car1', 'Bil 1 (model/årgang)', 'VW ID.4, 2023')}${hhField('car1km', 'Km pr. år', '15.000')}${hhField('car1cover', 'Dækning', 'Ansvar + kasko')}${hhField('car2', 'Bil 2 (model/årgang)', 'Peugeot 107, 20xx')}${hhField('car2km', 'Km pr. år', '')}${hhField('car2cover', 'Dækning', 'Ansvar + delkasko?')}</div>
      <div class="row2" style="margin-top:8px">${hhField('claimFree', 'Skadesfri år (bil)', '')}</div>
      <div class="row2" style="margin-top:8px">${hhField('jobs', 'Beskæftigelse (til ulykke)', 'fx Peter: kontor · Anna: sygeplejerske')}<label class="field">Børn <span class="muted" style="font-size:11px">· beregnet</span><input class="inp" value="${esc(kidsText())}" disabled></label></div>
      ${S.ins.facts ? `<p class="muted" style="font-size:12.5px;margin:6px 0 0">Felter mærket “fra policen” opdateres automatisk, når Claude læser nye policer${S.ins.facts.date ? ' (senest ' + esc(dkDate(S.ins.facts.date)) + ')' : ''}.</p>` : ''}
      <label class="chk" style="margin-top:8px"><input type="checkbox" data-hh="showPrice" ${S.hh.showPrice ? 'checked' : ''}><span>Oplys nuværende pris i forespørgslen (kan give et skarpere tilbud, men afslører jeres niveau)</span></label>
    </div></details>
    <details class="fold" style="margin-top:10px"><summary>3 · Forespørgsel klar til at sende</summary><div style="padding:10px 0">
      <textarea class="gen" id="genText" aria-label="Tilbudsforespørgsel">${esc(quoteText())}</textarea>
      <div class="toolbar" style="margin-top:8px"><button class="btn primary small" data-act="copyGen">Kopiér tekst</button>
        <a class="btn small" id="mailLink" href="mailto:?subject=${encodeURIComponent('Anmodning om tilbud på forsikringer')}&body=${encodeURIComponent(quoteText())}">Åbn i mail</a>
        <span class="muted" style="font-size:12.5px">Mail-linket virker ikke i alle apps – brug Kopiér og indsæt i stedet.</span></div>
      ${recommendedHtml()}
      <details class="fold" style="margin-top:12px"><summary>Alle selskaber (${INSURERS.length}) og sammenligningssider</summary>
      <h4 style="margin:10px 0 8px;font-size:13px">Alle selskaber – indsæt teksten i deres tilbudsformular</h4>
      <div class="links">${INSURERS.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}<small>${u.replace(/^https?:\/\/(www\.)?/, '')}</small></a>`).join('')}</div>
      <h4 style="margin:14px 0 8px;font-size:13px">Sammenlign og læs op</h4>
      <div class="links">
        <a href="https://www.forsikringsguiden.dk" target="_blank" rel="noopener">Forsikringsguiden<small>Tænk og F&amp;P – sammenlign priser</small></a>
        <a href="https://taenk.dk/privatoekonomi/forsikringer/forsikring-bedst-billigst" target="_blank" rel="noopener">Tænk<small>Bedst og billigst forsikring</small></a>
        <a href="https://www.bolius.dk/sammenlign-pakkerabat-paa-forsikringer-med-nyt-vaerktoej-92285" target="_blank" rel="noopener">Bolius<small>Sammenlign pakkerabat</small></a>
        <a href="https://giraffy.com/dk/da/insurance/home-insurance" target="_blank" rel="noopener">Giraffy<small>Sammenlign indbo</small></a>
        <a href="https://giraffy.com/dk/da/insurance/auto-insurance" target="_blank" rel="noopener">Giraffy<small>Sammenlign bilforsikring</small></a>
        <a href="https://fdm.dk/forsikringer/opsig-forsikring" target="_blank" rel="noopener">FDM<small>Sådan opsiger du</small></a>
      </div></details>
    </div></details></div>`;
  // quotes
  h += `<div class="card"><h2>Modtagne tilbud</h2>
    ${quotes.map(q => { const ln = L.find(x => x.l.id === q.lineId); const cur = ln ? insPrice(ln.l).now : 0; const d = cur - qYear(q);
      return `<div class="quote"><div><b>${esc(q.company)}</b> · ${esc(ln ? ln.l.name : 'Ukendt')} <span class="muted">· ${esc(q.date || '')}</span>
        ${q.status === 'valgt' ? '<span class="badge good">✓ Valgt</span>' : q.status === 'afvist' ? '<span class="badge">Afvist</span>' : ''}
        ${q.monthly === 'ja' ? `<span class="badge good">✓ Månedlig${q.monthlyFee ? ' +' + fmt(q.monthlyFee) + ' kr/md' : ''}</span>` : q.monthly === 'nej' ? '<span class="badge crit">⚠ Ikke månedlig – opfylder ikke kravet</span>' : '<span class="badge warn">Månedlig betaling? Spørg</span>'}
        <div class="muted" style="font-size:13px">${q.deductible ? 'Selvrisiko ' + esc(q.deductible) + ' · ' : ''}${esc(q.notes || '')}</div></div>
        <div style="text-align:right"><b class="num">${kr(q.yearly)}/år</b><div style="font-size:12.5px" class="${d > 0 ? 'st-good' : 'st-crit'}">${cur ? (d > 0 ? '▼ ' + kr(d) + ' billigere' : '▲ ' + kr(-d) + ' dyrere') : ''}</div>
        <div class="inline" style="justify-content:flex-end;margin-top:6px">${q.status !== 'valgt' && d > 0 && q.monthly !== 'nej' ? `<button class="btn small primary" data-act="useQuote" data-id="${q.id}">Skift til dette tilbud</button>` : ''}<button class="btn small" data-act="editQuote" data-id="${q.id}">Ret</button></div></div></div>`; }).join('') || '<p class="muted">Ingen tilbud endnu. Når I får et tilbud, så registrér det her – så regner appen besparelsen ud.</p>'}
    <div style="padding-top:10px"><button class="btn small" data-act="editQuote">+ Registrér tilbud</button></div></div>`;
  h += `<details class="fold card" style="padding:12px 16px"><summary>Godt at vide om at skifte</summary><ul style="margin:0;padding-left:20px;color:var(--ink-2);font-size:14px">
    <li>De fleste forsikringer kan opsiges med mindst en måneds varsel til udløbet af forsikringsåret (hovedforfald). Mod gebyr kan de fleste opsiges med 30 dages varsel til udgangen af en måned.</li>
    <li>Opsiger I inden for det første forsikringsår, betaler I et ekstra gebyr.</li>
    <li>Bygningsbrandforsikringen kan kun opsiges, hvis huset ikke har lån – eller hvis et andet selskab overtager den. Bilens ansvarsforsikring kan kun opsiges, hvis den samtidig flyttes til et nyt selskab.</li>
    <li>Det nye selskab sørger typisk for opsigelsen. Sammenlign altid dækning og selvrisiko – ikke kun pris.</li>
    <li>Brug tilbuddene til at forhandle: ring til jeres nuværende selskab med det bedste tilbud i hånden.</li>
  </ul><p class="muted" style="font-size:12.5px;margin:8px 0 0">Kilde: <a href="https://fdm.dk/forsikringer/opsig-forsikring" target="_blank" rel="noopener">FDM – Opsig forsikring</a>. Tjek altid jeres egne forsikringsbetingelser.</p></details>`;
  h = `<h1>Forsikringer</h1><p class="sub">Policer, tilbud og dækninger.</p>` + segBar('ins', INSEG, 'Forsikringer') + hp + segPanel('ins', INSEG, 't', h) + segPanel('ins', INSEG, 'd', coverCard(b) + pensionCard());
  return h;
}
function refreshGen(){ const g = $('#genText'); if (!g) return; const t = quoteText(); g.value = t; const ml = $('#mailLink'); if (ml) ml.href = 'mailto:?subject=' + encodeURIComponent('Anmodning om tilbud på forsikringer') + '&body=' + encodeURIComponent(t); }
const defSel = l => needsMonthly(l) && !/bank|livsforsikring|gebyr|sundhed|danica/i.test(l.name);
// Bankforsikringer er obligatoriske i forhold til lån: de er ikke med i tilbud, gennemgang eller overlap
const isSel = l => viaOf(l) === 'bank' ? false : S.qsel ? S.qsel.has(l.id) : defSel(l);
function hhField(k, label, ph){ const f = (S.ins.facts || {})[k];
  if (f) return `<label class="field">${label} <span class="muted" style="font-size:11px">· fra policen</span><input class="inp" value="${esc(f)}" disabled title="Opdateres automatisk, når Claude læser nye policer"></label>`;
  return `<label class="field">${label}<input class="inp" data-hh="${k}" value="${esc(S.hh[k] || '')}" placeholder="${esc(ph)}"></label>`; }
function kidsText(){ const y = new Date().getFullYear(); const ks = (S.hh.children || []).map(k => { const p = ymParse(k.born); return p ? `${k.name} (${y - p.y} år)` : k.name; }); return ks.length ? ks.join(', ') : ''; }
function quoteText(){
  const b = B(); if (!b) return '';
  const F = S.ins.facts || {}, hh = Object.assign({}, S.hh, {kids: kidsText() || S.hh.kids}, Object.fromEntries(Object.entries(F).filter(([k, v]) => v && k !== 'date'))), L = insLines(b);
  const chosen = L.filter(x => isSel(x.l));
  const ln = (k, l) => hh[k] ? `- ${l}: ${hh[k]}\n` : '';
  let t = `Hej\n\nVi vil gerne have et uforpligtende tilbud på følgende forsikringer:\n\n`;
  chosen.forEach(({l}) => { const m = S.ins.lines[l.id] || {}; const pr = hh.showPrice ? ` Nuværende pris: ${fmt(insPrice(l).now)} kr/år.` : '';
    t += m.coverage ? `- ${m.coverage}${pr}\n\n` : `- ${l.name.replace(/^Bil:\s*/i, 'Bilforsikring: ')}${m.deductible ? ` (selvrisiko i dag ${m.deductible})` : ''}${pr}\n`; });
  t += `\nOm os:\n` + ln('names', 'Navne') + ln('address', 'Adresse') + ln('birth', 'Fødselsår') + ln('kids', 'Børn') + ln('jobs', 'Beskæftigelse') + ln('union', 'Medlemskaber');
  if (hh.houseType || hh.area || hh.built) t += `\nBolig:\n` + ln('houseType', 'Type') + ln('area', 'Boligareal m²') + ln('built', 'Opførelsesår') + ln('roof', 'Tag') + ln('basement', 'Kælder m²') + ln('contents', 'Indbosum');
  if (hh.car1 || hh.car2) t += `\nBiler:\n` + (hh.car1 ? `- ${hh.car1}${hh.car1km ? ', ' + hh.car1km + ' km/år' : ''}${hh.car1cover ? ', ønsket dækning: ' + hh.car1cover : ''}\n` : '') + (hh.car2 ? `- ${hh.car2}${hh.car2km ? ', ' + hh.car2km + ' km/år' : ''}${hh.car2cover ? ', ønsket dækning: ' + hh.car2cover : ''}\n` : '') + ln('claimFree', 'Skadesfri år');
  if (hh.current) t += `\nVi er i dag forsikret hos ${hh.current}.`;
  t += `\nVi ønsker mindst samme dækning som i dag og vil gerne høre om samle-/pakkerabat${hh.union ? ' og medlemsrabatter' : ''}. Oplys venligst pris pr. år, selvrisiko og væsentlige forskelle i dækning.\n\nKrav: Vi betaler altid månedligt. Bekræft venligst, at forsikringerne kan betales månedligt, og oplys evt. gebyr ved månedlig betaling.\n\nMed venlig hilsen\n${hh.names || ''}${hh.phone ? '\nTlf. ' + hh.phone : ''}`;
  return t;
}
function insEditModal(lid){
  const b = B(), l = insLines(b).find(x => x.l.id === lid).l, m = S.ins.lines[lid] || {}, p = insPrice(l);
  openModal(`<h2>${esc(l.name)}</h2><p class="muted" style="margin:0 0 12px">Budget ${esc(S.year)}: ${kr(p.budget)} · seneste pris ${fmt(p.last)} kr × ${p.n} = ${kr(p.now)}/år</p>
    <div class="row2"><label class="field">Selskab<input class="inp" id="imProv" value="${esc(m.provider || '')}" list="insList" placeholder="fx Tryg"></label>
    <label class="field">Hovedforfald (måned)<select class="inp" id="imRen"><option value="">Ved ikke</option>${MONL.map((x, i) => `<option value="${i + 1}" ${+m.renewal === i + 1 ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
    <div class="row2" style="margin-top:10px"><label class="field">Policenummer<input class="inp" id="imPol" value="${esc(m.policy || '')}"></label>
    <label class="field">Selvrisiko<input class="inp" id="imDed" value="${esc(m.deductible || '')}" placeholder="fx 5.000 kr"></label></div>
    <div class="row2" style="margin-top:10px"><label class="field">Gennem<select class="inp" id="imVia">${Object.entries(VIA).map(([k, v]) => `<option value="${k}" ${viaOf(l) === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="field">Betaling<select class="inp" id="imTerms">${['Månedlig', 'Kvartalsvis', 'Halvårlig', 'Årlig'].map(x => `<option ${(m.terms || payTerms(l).t || 'Månedlig') === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
    <p class="muted" style="margin:6px 0 0;font-size:13px">Krav om månedlig betaling gælder kun forsikringsselskaber. Forsikringer gennem bank og pension beholdes som de er.</p>
    <div class="row2" style="margin-top:10px"><label class="field">Ny pris (kr/md)<input class="inp num" id="imNext" inputmode="decimal" value="${l.next && l.next.kind !== 'pct' ? fmt(l.next.val) : m.nextPrice ? fmt(m.nextPrice) : (p.next ? fmt(p.next.monthly) : '')}" placeholder="fx 477"></label>
    <label class="field">Gælder fra år<input class="inp num" id="imNextY" inputmode="numeric" value="${esc((l.next && l.next.year) || m.nextYear || (p.next && p.next.year) || (+S.year + 1))}" placeholder="fx 2027"></label></div>
    <label class="field" style="margin-top:10px">Dækning (bruges i tilbudsforespørgslen)<textarea class="inp" id="imCov" placeholder="fx Kasko, vejhjælp, glas…" style="min-height:110px">${esc(m.coverage || '')}</textarea></label>
    ${m.details ? `<details class="fold" style="margin-top:10px"><summary>Policeoplysninger</summary><div class="muted" style="font-size:13px;white-space:pre-wrap;margin-top:6px">${esc(m.details)}</div></details>` : ''}
    <datalist id="insList">${INSURERS.map(x => `<option value="${x[0]}">`).join('')}</datalist>
    ${docsHtml(lid)}
    <div class="acts"><button class="btn" data-act="imPolicy">Ny pris / nyt selskab…</button><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="imSave">Gem</button></div>`, () => {
    MODAL_ACTS = { imPolicy(){ closeModal(); policyModal({replace: lid}); }, imSave(){ S.ins.lines[lid] = Object.assign({}, m, {provider: $('#imProv').value.trim(), renewal: $('#imRen').value, policy: $('#imPol').value.trim(), deductible: $('#imDed').value.trim(), coverage: $('#imCov').value.trim(), nextPrice: null, nextYear: null, terms: $('#imTerms').value, via: $('#imVia').value}); saveIns();
      const nv = parseNum($('#imNext').value), ny2 = parseNum($('#imNextY').value);
      if (nv && ny2){ if (!(l.next && l.next.kind !== 'pct' && +l.next.val === nv && +l.next.year === ny2)) l.next = {year: ny2, kind: 'amt', val: nv, from: (l.next && +l.next.from) || 1}; }
      else if (!$('#imNext').value.trim() && l.next && l.next.kind !== 'pct') delete l.next;
      saveYear(); closeModal(); render(); } };
  });
}
function quoteModal(id, co){
  const b = B(), L = insLines(b), q = id ? clone(S.quotes[id]) : {id: 'q' + Date.now().toString(36) + uid().slice(0, 3), date: new Date().toISOString().slice(0, 10), status: 'modtaget', company: co || ''};
  openModal(`<h2>${id ? 'Ret tilbud' : 'Registrér tilbud'}</h2>
    <label class="field" style="margin-top:12px">Forsikring<select class="inp" id="qmLine">${L.filter(({l}) => viaOf(l) !== 'bank' || q.lineId === l.id).map(({l}) => `<option value="${l.id}" ${q.lineId === l.id ? 'selected' : ''}>${esc(l.name)} (nu ${fmt(insPrice(l).now)} kr/år)</option>`).join('')}</select></label>
    <div class="row2" style="margin-top:10px"><label class="field">Selskab<input class="inp" id="qmCo" value="${esc(q.company || '')}" list="insList2"></label>
    <label class="field">Pris pr. år (kr)<input class="inp num" id="qmYear" inputmode="decimal" value="${kr0(q.yearly)}"></label></div>
    <div class="row2" style="margin-top:10px"><label class="field">Kan betales månedligt? (krav)<select class="inp" id="qmMon"><option value="">Ved ikke endnu</option><option value="ja" ${q.monthly === 'ja' ? 'selected' : ''}>Ja</option><option value="nej" ${q.monthly === 'nej' ? 'selected' : ''}>Nej</option></select></label>
    <label class="field">Gebyr ved månedlig betaling (kr/md)<input class="inp num" id="qmFee" inputmode="decimal" value="${kr0(q.monthlyFee)}" placeholder="0"></label></div>
    <div class="row2" style="margin-top:10px"><label class="field">Selvrisiko<input class="inp" id="qmDed" value="${esc(q.deductible || '')}"></label>
    <label class="field">Status<select class="inp" id="qmSt"><option value="modtaget">Modtaget</option><option value="valgt" ${q.status === 'valgt' ? 'selected' : ''}>Valgt</option><option value="afvist" ${q.status === 'afvist' ? 'selected' : ''}>Afvist</option></select></label></div>
    <label class="field" style="margin-top:10px">Dækning / noter<textarea class="inp" id="qmNotes">${esc(q.notes || '')}</textarea></label>
    <datalist id="insList2">${INSURERS.map(x => `<option value="${x[0]}">`).join('')}</datalist>
    <div class="acts">${id ? '<button class="btn danger" data-act="qmDel">Slet</button>' : ''}<span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="qmSave">Gem</button></div>`, () => {
    MODAL_ACTS = {
      qmDel(){ delete S.quotes[q.id]; delQuote(q.id); closeModal(); render(); },
      qmSave(){ const y = parseNum($('#qmYear').value), co = $('#qmCo').value.trim(); if (!co || !y){ toast('Udfyld selskab og pris'); return; }
        Object.assign(q, {lineId: $('#qmLine').value, company: co, yearly: y, deductible: $('#qmDed').value.trim(), status: $('#qmSt').value, notes: $('#qmNotes').value.trim(), monthly: $('#qmMon').value, monthlyFee: parseNum($('#qmFee').value) || 0});
        S.quotes[q.id] = q; saveQuote(q); closeModal(); render(); }
    };
  });
}
function policyModal(opts = {}){
  const now = new Date(), b = B(), L = insLines(b), ys = Object.keys(S.years).sort().filter(y => +y >= +S.year);
  let defY = S.year, defM = 0;
  if (+S.year === now.getFullYear()){ defM = now.getMonth() + 1; if (defM > 11){ if (S.years[String(+S.year + 1)]){ defY = String(+S.year + 1); defM = 0; } else defM = 11; } }
  const rep = opts.replace != null ? opts.replace : (L[0] ? L[0].l.id : ''), m0 = rep ? (S.ins.lines[rep] || {}) : {};
  openModal(`<h2>${opts.quote ? 'Skift til tilbud' : 'Ny eller ændret forsikring'}</h2><p class="muted" style="margin:0 0 12px">Budgettet opdateres automatisk fra første betaling – også i senere budgetår.</p>
    <label class="field">Hvad drejer det sig om?<select class="inp" id="pmRep"><option value="">Ny police (kommer oven i de andre)</option>${L.map(({l}) => `<option value="${l.id}" ${l.id === rep ? 'selected' : ''}>Erstatter: ${esc(l.name)}</option>`).join('')}</select></label>
    <div class="row2" style="margin-top:10px"><label class="field" id="pmNameF">Navn på posten<input class="inp" id="pmName" placeholder="fx Bil: Tesla Model Y"></label>
    <label class="field">Selskab<input class="inp" id="pmCo" value="${esc(opts.company || m0.provider || '')}" list="pmCos"></label></div>
    <datalist id="pmCos">${INSURERS.map(x => `<option value="${x[0]}">`).join('')}</datalist>
    <div class="row3" style="margin-top:10px"><label class="field">Pris pr. betaling (kr)<input class="inp num" id="pmPrice" inputmode="decimal" value="${opts.price ? fmt(opts.price) : ''}"></label>
    <label class="field">Betaling<select class="inp" id="pmUnit"><option value="1">Hver måned</option><option value="3">Kvartalsvis</option><option value="6">Halvårligt</option><option value="12">Årligt</option></select></label>
    <label class="field">Første betaling<span style="display:flex;gap:6px"><select class="inp" id="pmM">${MONL.map((x, i) => `<option value="${i}" ${i === defM ? 'selected' : ''}>${x}</option>`).join('')}</select><select class="inp" id="pmY" style="max-width:92px">${ys.map(y => `<option ${y === defY ? 'selected' : ''}>${y}</option>`).join('')}</select></span></label></div>
    <div class="row2" style="margin-top:10px"><label class="field">Selvrisiko<input class="inp" id="pmDed" value="${esc(opts.deductible || m0.deductible || '')}"></label>
    <label class="field">Hovedforfald<select class="inp" id="pmRen"><option value="">Samme som første betaling</option>${MONL.map((x, i) => `<option value="${i + 1}">${x}</option>`).join('')}</select></label></div>
    <label class="field" style="margin-top:10px">Dækning<textarea class="inp" id="pmCov">${esc(m0.coverage || '')}</textarea></label>
    <label class="chk" style="margin-top:10px"><input type="checkbox" id="pmSwitch" ${opts.quote ? 'checked' : ''}><span><b>Vi har skiftet forsikring</b> – næste forsikringsgennemgang om ${REVIEW_YEARS} år</span></label>
    <p id="pmPrev" class="muted" style="margin:10px 0 0"></p>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="pmGo">Opdatér budget</button></div>`, sheet => {
    const prev = () => { const isNew = !$('#pmRep').value; $('#pmNameF').style.display = isNew ? '' : 'none';
      const y = $('#pmY').value, m = +$('#pmM').value, f = +$('#pmUnit').value, pr = parseNum($('#pmPrice').value), later = ys.filter(x => +x > +y);
      $('#pmPrev').innerHTML = (pr ? `Årspris ${kr(pr * 12 / f)}. Opdaterer ${y} fra ${MONL[m]}${later.length ? ' og hele ' + later.join(', ') : ''}.` : 'Skriv prisen pr. betaling.') + (f !== 1 ? ' <span class="st-crit">⚠ I har krav om månedlig betaling – spørg selskabet om månedlig betaling.</span>' : '');
      const cur = (S.ins.lines[$('#pmRep').value] || {}).provider || ''; if (!opts.quote && !$('#pmSwitch').dataset.touched) $('#pmSwitch').checked = !!$('#pmRep').value && !!$('#pmCo').value.trim() && norm($('#pmCo').value.trim()) !== norm(cur); };
    sheet.addEventListener('click', e => { if (e.target.id === 'pmSwitch') e.target.dataset.touched = '1'; });
    sheet.addEventListener('input', prev); sheet.addEventListener('change', e => { if (e.target.id === 'pmRep' && !opts.quote){ const mm = S.ins.lines[e.target.value] || {}; $('#pmCo').value = mm.provider || ''; $('#pmDed').value = mm.deductible || ''; $('#pmCov').value = mm.coverage || ''; } prev(); }); prev();
    MODAL_ACTS = { pmGo(){
      const repId = $('#pmRep').value, name = $('#pmName').value.trim(), co = $('#pmCo').value.trim(), pr = parseNum($('#pmPrice').value), f = +$('#pmUnit').value, y0 = $('#pmY').value, mStart = +$('#pmM').value;
      if (!pr){ $('#pmPrice').focus(); return; } if (!repId && !name){ $('#pmName').focus(); return; }
      const id = repId || uniqueLineId(name);
      const pay = m => ((m - mStart) % f + f) % f === 0;
      Object.keys(S.years).sort().filter(y => +y >= +y0).forEach(y => {
        const by = S.years[y]; let hit = findLineIn(by, id), l;
        if (!hit){ const cat = by.categories.find(c => c.type === 'insurance') || by.categories.find(c => c.type !== 'income'); l = {id, name: name || (findLineIn(b, id) || {l: {name: 'Forsikring'}}).l.name, amounts: Array(12).fill(0)}; cat.lines.push(l); }
        else l = hit.l;
        for (let m = (y === y0 ? mStart : 0); m < 12; m++){ setPlan(by, l, m, pay(m) ? pr : 0); }
        const clean = String(l.note || '').replace(/(?:pr\.?|fra|per)\s*(?:\d{1,2}\s*[\/.]\s*\d{1,2}\s*[\/.]?\s*)?\d{4}\s*:?\s*(?:kr\.?\s*)?\d[\d.]*(?:,\d+)?,?-?/gi, '').trim();
        const nt = `${co || 'Ny pris'} fra ${MONL[mStart]} ${y0}: ${fmt(pr)} kr ${f === 1 ? 'pr. md.' : f === 3 ? 'pr. kvartal' : f === 6 ? 'pr. halvår' : 'pr. år'}`;
        l.note = (clean ? clean + '\n' : '') + nt;
        saveYear(y);
      });
      const meta = Object.assign({}, S.ins.lines[id] || {}, {provider: co, deductible: $('#pmDed').value.trim(), coverage: $('#pmCov').value.trim(), renewal: $('#pmRen').value || String(mStart + 1), nextPrice: null, nextYear: null, terms: f === 1 ? 'Månedlig' : f === 3 ? 'Kvartalsvis' : f === 6 ? 'Halvårlig' : 'Årlig'});
      if ($('#pmSwitch').checked) registerSwitch(y0 + '-' + String(mStart + 1).padStart(2, '0') + '-01');
      S.ins.lines[id] = meta; saveIns();
      if (opts.quote && S.quotes[opts.quote]){ const q = S.quotes[opts.quote]; q.status = 'valgt'; saveQuote(q); }
      closeModal(); render(); toast('Budgettet er opdateret med den nye forsikring ✓');
    } };
  });
}
function useQuoteModal(id){
  const q = S.quotes[id]; const ys = Object.keys(S.years).sort();
  openModal(`<h2>Brug tilbud fra ${esc(q.company)}</h2><p class="muted" style="margin:0 0 12px">${kr(q.yearly)} pr. år. Budgetposten opdateres fra den valgte måned.</p>
    <div class="row3"><label class="field">År<select class="inp" id="uqY">${ys.map(y => `<option ${y === (ys.includes(String(+S.year + 1)) ? String(+S.year + 1) : S.year) ? 'selected' : ''}>${y}</option>`).join('')}</select></label>
    <label class="field">Fra måned<select class="inp" id="uqM">${MONL.map((m, i) => `<option value="${i}">${m}</option>`).join('')}</select></label>
    <label class="field">Betaling<select class="inp" id="uqP"><option value="m">Månedlig (pris/12)</option><option value="q">Kvartalsvis (pris/4)</option><option value="y">Årligt (hele beløbet)</option></select></label></div>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="uqGo">Opdatér budget</button></div>`, () => {
    MODAL_ACTS = { uqGo(){
      const y = $('#uqY').value, m0 = +$('#uqM').value, p = $('#uqP').value, b = S.years[y];
      let line = null; b.categories.forEach(c => c.lines.forEach(l => { if (l.id === q.lineId) line = l; }));
      if (!line){ toast('Posten findes ikke i ' + y); return; }
      for (let m = m0; m < 12; m++) setPlan(b, line, m, p === 'm' ? Math.round(q.yearly / 12) : p === 'q' ? ((m - m0) % 3 ? 0 : Math.round(q.yearly / 4)) : m === m0 ? Math.round(q.yearly) : 0);
      const note = `Skiftet til ${q.company} fra ${MONL[m0]} ${y}`; line.note = line.note ? line.note + '\n' + note : note;
      saveYear(y); q.status = 'valgt'; saveQuote(q);
      const m = S.ins.lines[q.lineId] || (S.ins.lines[q.lineId] = {}); m.provider = q.company; saveIns();
      closeModal(); render(); toast('Budgettet er opdateret ✓');
    } };
  });
}

/* ---------- IDEAS ---------- */
/* ---------- SKAT (forskudsopgørelse og årsopgørelse) ---------- */
/* Satser er skøn og kan rettes under "Ret satser" – tjek altid skat.dk for det aktuelle år */
// Det ekstra nedslag på 8 % gælder kun de første 50.000 kr i renter pr. person
const RENTE_CAP = 50000, renteVal = (r, v) => Math.min(r, RENTE_CAP) * v + Math.max(0, r - RENTE_CAP) * Math.max(0, v - .08);
const TAXP = {rentVal: 0.33, ligVal: 0.255, unionCap: 7000, kmA: 2.44, kmB: 1.22, kmLow: 24, kmMid: 120};
const TAXP_Y = {2025: {kmA: 2.23, kmB: 1.12}, 2026: {kmA: 3.17, kmB: 1.59}}; // kørselssatser, der kun gælder det år (2026 var midlertidigt forhøjet)
const taxData = () => Object.assign({years: {}, params: {}, docRead: {}}, S.hh.tax || {});
const taxP = Y => Object.assign({}, TAXP, TAXP_Y[Y] || {}, taxData().params || {});
const taxYear = () => { const n = new Date(); return n.getMonth() >= 10 ? n.getFullYear() + 1 : n.getFullYear(); };
const taxBudget = Y => S.years[String(Y)] || S.years[String(Y - 1)] || B();
function taxPersons(b){ const ps = allLines(b, (l, c) => c.type === 'income' && /^overf(ø|oe)rt fra\s+/i.test(l.name)).map(x => x.l.name.replace(/^overf(ø|oe)rt fra\s+/i, '').trim()); return ps.length ? ps : ['Person 1', 'Person 2']; }
const personOf = (name, ps) => ps.find(p => norm(name).includes(norm(p))) || null;
const taxLoansAll = b => allLines(b, (l, c) => !l.oneOff && sum(l.amounts) > 0 && (c.type === 'loan' || /realkredit|totalkredit|boliglån|billån/i.test(l.name)));
const taxLoans = b => taxLoansAll(b).filter(({l}) => !(taxData().noInterest || {})[l.id]);
const loanKind = l => /realkredit|totalkredit|nykredit|realkredit danmark|dlr\b|brf\b/i.test(l.name) ? 'realkredit' : 'bank';
const TAX_KIND = {realkredit: 'Realkredit', bank: 'Bank/pengeinstitut', andet: 'Andet'};
function saveTax(fn){ const td = JSON.parse(JSON.stringify(taxData())); fn(td); S.hh = Object.assign({}, S.hh, {tax: td}); saveHH(); }
const taxYearData = (td, Y) => (td.years[Y] = td.years[Y] || {});
/* Forventede renter for et år, til forskudsopgørelsen. Realkredit: ydelsen i budgettet minus afdraget (kendes fra årsoversigten og vokser med lånets rente).
   Banklån: restgælden regnet frem måned for måned med lånets rente og ydelse. Null, når der mangler oplysninger. */
function expRente(l, Y){ const ln = ((S.loans || {}).lines || {})[l.id], by = S.years[String(Y)], hit = by && findLineIn(by, l.id); if (!ln || !hit || !sum(hit.l.amounts)) return null;
  if (loanKind(l) === 'realkredit'){ const ps = ln.parts; if (!Array.isArray(ps) || !ps.length || !ps.every(p => p.afdrag != null && isFinite(+p.afdrag)) || ps.some(p => p.afdragsfriTil && +String(p.afdragsfriTil).slice(0, 4) < Y)) return null;
    const y0 = +String(ln.asOf || '').slice(0, 4) || Y - 1, v = Math.round((sum(hit.l.amounts) - sum(ps.map(p => +p.afdrag * Math.pow(1 + (+p.kupon || 0) / 100, Math.max(0, Y - y0))))) / 100) * 100; return v > 0 ? v : null; }
  const rm = l.name.match(/(\d+(?:[,.]\d+)?)\s*%/), rate = ln.kupon != null && ln.kupon !== '' ? +ln.kupon : rm ? parseFloat(rm[1].replace(',', '.')) : 0, nz = hit.l.amounts.map(Number).filter(v => v), pay = +ln.pay || sum(nz) / nz.length, d = String(ln.date || '').match(/^(\d{4})-(\d{2})/);
  if (!(+ln.rest > 0) || !(rate > 0) || !d) return null; let P = +ln.rest, int = 0; const from = (Y - +d[1]) * 12 - (+d[2] - 1); if (from < 0 && from < -11) return null;
  for (let m = Math.min(0, from); m < from + 12 && P > .5; m++){ const q = P * rate / 1200; if (m >= from) int += q; P = m < 0 ? P : P + q - pay; }
  return int > 0 ? Math.round(int / 50) * 50 : null; }
// Afviger det indtastede tydeligt fra det forventede?
function renteCheck(x, Y){ const exp = x.est || x.rente == null ? null : expRente(x.l, Y); return exp && Math.abs(x.rente - exp) > Math.max(500, exp * .03) ? {exp, diff: x.rente - exp} : null; }
// Forventede renter pr. person i de felter, der står på skat.dk
function rentePersons(t){ const out = {}; t.ps.forEach(p => { out[p] = {}; }); let ok = true;
  t.loans.forEach(x => { const v = expRente(x.l, t.Y); if (v == null){ ok = false; return; } const who = x.owner === 'begge' ? t.ps : [x.owner], k = x.kind === 'realkredit' ? 'Realkreditinstitutter' : x.kind === 'bank' ? 'Pengeinstitutter' : 'Andet'; who.forEach(p => { if (out[p]) out[p][k] = (out[p][k] || 0) + v / who.length; }); });
  return {by: out, ok, any: Object.values(out).some(o => Object.keys(o).length)}; }
const rentePersonsTxt = t => { const r = rentePersons(t); return Object.entries(r.by).filter(([, o]) => Object.keys(o).length).map(([p, o]) => `${p}: ${Object.entries(o).map(([k, v]) => `${k.toLowerCase()} ${kr(Math.round(v))}`).join(', ')}`).join(' · '); };
function renteBox(t){ const r = rentePersons(t); if (!r.any || !t.loans.some(x => renteCheck(x, t.Y) || (x.est && x.calc))) return ''; const keys = [...new Set(Object.values(r.by).flatMap(o => Object.keys(o)))], off = t.loans.filter(x => { const v = expRente(x.l, t.Y); return v != null && (x.est || x.rente == null || renteCheck(x, t.Y)); }), miss = t.loans.filter(x => expRente(x.l, t.Y) == null);
  return `<div class="box" id="renteBox" style="margin:10px 0"><h4 style="margin:0 0 4px">Skriv disse renter på forskudsopgørelsen ${t.Y}</h4><div class="muted" style="font-size:12.5px;margin-bottom:6px">Forventede renter og bidrag uden afdrag. I retter hver jeres på skat.dk.</div>
    <div class="tscroll"><table class="t" style="font-size:13px;width:100%"><thead><tr><th style="text-align:left">Renter af gæld til</th>${t.ps.map(p => `<th class="num">${esc(p)}</th>`).join('')}</tr></thead><tbody>${keys.map(k => `<tr><td>${k}</td>${t.ps.map(p => `<td class="num"><b>${r.by[p][k] ? kr(Math.round(r.by[p][k])) : '–'}</b></td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${miss.length ? `<div class="muted" style="font-size:12.5px;margin-top:6px">Mangler: ${miss.map(x => esc(x.l.name)).join(', ')} – udfyld restgæld og rente under lånet, så regnes det også.</div>` : ''}
    ${off.length ? `<div style="margin-top:8px"><button class="btn small primary" data-act="renteUse" data-y="${t.Y}">Rettet på skat.dk – brug tallene her</button></div>` : '<div class="st-good" style="font-size:13px;margin-top:6px">✓ Tallene her i appen passer</div>'}</div>`; }
// exp: regn med de forventede renter, hvor det indtastede tydeligt afviger
function taxCalc(Y, exp){
  const td = taxData(), b = taxBudget(Y), ty = td.years[Y] || {}, py = td.years[Y - 1] || {}, P = taxP(Y), ps = taxPersons(b);
  const per = Object.fromEntries(ps.map(p => [p, {rk: 0, bank: 0, andet: 0, akasse: 0, union: 0, bef: 0, other: 0}]));
  const loans = taxLoans(b).map(({l, c}) => { const e = (ty.loans || {})[l.id] || {}, pe = (py.loans || {})[l.id] || {};
    const ex = expRente(l, +Y), rente = e.rente != null && e.rente !== '' ? +e.rente : ex != null ? ex : pe.rente != null && pe.rente !== '' ? +pe.rente : null, kind = e.kind || pe.kind || loanKind(l), owner = e.owner || pe.owner || 'begge';
    const rc = exp && e.rente != null && e.rente !== '' ? renteCheck({l, rente, est: false}, +Y) : null, use = rc ? rc.exp : rente;
    if (use != null){ const who = owner === 'begge' ? ps : [owner]; who.forEach(p => { if (per[p]) per[p][kind === 'realkredit' ? 'rk' : kind === 'bank' ? 'bank' : 'andet'] += use / who.length; }); }
    return {l, c, rente, kind, owner, est: !(e.rente != null && e.rente !== '') && rente != null, calc: ex != null, src: e.src || '', ydelse: sum(l.amounts)}; });
  allLines(b, (l, c) => c.type !== 'income' && sum(l.amounts) > 0).forEach(({l}) => { const p = personOf(l.name, ps);
    if (/a-kasse/i.test(l.name)){ if (p) per[p].akasse += sum(l.amounts); }
    else if (/\bdsr\b|fagforening|fagligt kontingent|\bhk\b|\b3f\b|\bida\b|djøf|\bfoa\b|\bblf\b|krifa/i.test(l.name)){ const who = p || personOf(S.hh.union || '', ps); if (who) per[who].union += sum(l.amounts); } });
  ps.forEach(p => { const cm = (ty.commute || {})[p] || {}; if (+cm.km && +cm.days){ const d = 2 * +cm.km; per[p].bef = Math.round((Math.max(0, Math.min(d, P.kmMid) - P.kmLow) * P.kmA + Math.max(0, d - P.kmMid) * P.kmB) * +cm.days); } });
  (ty.other || []).forEach(o => { const who = o.person === 'begge' ? ps : [o.person]; who.forEach(p => { if (per[p]) per[p].other += (+o.amount || 0) / who.length; }); });
  ps.forEach(p => { const x = per[p]; x.unionDed = Math.min(x.union, P.unionCap); x.rente = x.rk + x.bank + x.andet; x.lig = x.akasse + x.unionDed + x.bef + x.other; x.save = Math.round(renteVal(x.rente, P.rentVal) + x.lig * P.ligVal); });
  const restLine = yy => { const bb = S.years[String(yy)]; return bb ? sum(allLines(bb, l => /restskat/i.test(l.name)).map(x => sum(x.l.amounts))) : 0; };
  return {Y, b, ps, per, loans, P, ty, py, td, rest: restLine(Y - 1) || restLine(Y - 2), restY: restLine(Y - 1) ? Y - 1 : Y - 2};
}
function forskudItems(t){
  const ty = t.ty, ch = ty.check || {}, missing = t.loans.filter(x => x.rente == null), hint = /elev\b|studerende|under uddannelse/i.test(JSON.stringify(S.ins.lines || {})) ? ' (fx er en af jer stadig registreret som elev/studerende på en forsikring – er uddannelsen færdig?)' : '';
  return [
    {k: 'lon', t: `Forventet løn for ${t.ps.join(' og ')} er rettet til ${t.Y} – nyt job, løntrin, færdig uddannelse eller orlov${hint}`},
    {k: 'renter', t: missing.length ? `Renter mangler for ${missing.map(x => x.l.name).join(', ')} – skriv dem ind herunder` : `Renteudgifterne for ${t.Y} er skrevet ind på skat.dk`, auto: missing.length ? false : null},
    {k: 'kontingent', t: 'A-kasse og fagligt kontingent står på forskuddet (indberettes normalt automatisk)'},
    ty.commuteLater ? {k: 'befordring', t: `Kørsel tages med på årsopgørelsen for ${t.Y}`, auto: true} : {k: 'befordring', t: 'Befordringsfradrag er skrevet ind (eller I har under 24 km tur-retur)'},
    {k: 'bolig', t: 'Ejendomsværdiskat og grundskyld passer med jeres seneste vurdering'},
    ty.otherLater ? {k: 'andre', t: `Håndværker- og servicefradrag m.m. tages med på årsopgørelsen for ${t.Y}`, auto: true} : {k: 'andre', t: 'Andre fradrag er med: håndværkerfradrag (service/grøn), gaver til velgørenhed, underholdsbidrag'},
    {k: 'gemt', t: `Forskudsopgørelsen for ${t.Y} er gemt på skat.dk`}
  ].map(i => Object.assign(i, {done: i.auto === false ? false : i.auto === true ? true : !!ch[i.k]}));
}
function taxCard(Y){
  const t = taxCalc(Y, true), P = t.P, fix = t.loans.some(x => renteCheck(x, Y)), items = forskudItems(t).map(i => i.k === 'renter' && fix ? Object.assign(i, {t: `Renterne for ${Y} skal rettes på skat.dk – se tallene øverst. Sæt kryds, når I begge har rettet dem`, auto: null, done: false, act: 'renteUse'}) : i), done = items.filter(i => i.done).length, tot = k => sum(t.ps.map(p => t.per[p][k]));
  const money = v => v ? kr(Math.round(v)) : '–';
  const personTable = p => { const x = t.per[p]; const r = (lab, v, note) => v ? `<tr><td style="white-space:normal;padding-left:0">${lab}${note ? `<div class="muted" style="font-size:11.5px">${note}</div>` : ''}</td><td class="num" style="white-space:nowrap;vertical-align:top;padding-right:0">${kr(Math.round(v))}</td></tr>` : '';
    return `<div class="box" style="margin:8px 0"><h4 style="margin:0 0 4px">${esc(p)}</h4><table class="t" style="font-size:13px;width:100%;table-layout:auto"><tbody>
      ${r('Renteudgifter af gæld til realkreditinstitutter', x.rk)}${r('Renteudgifter af gæld til pengeinstitutter', x.bank)}${r('Andre renteudgifter', x.andet)}
      ${r('Befordringsfradrag', x.bef, ((t.ty.commute || {})[p] ? `${fmt((t.ty.commute || {})[p].km)} km hver vej · ${fmt((t.ty.commute || {})[p].days)} dage` : ''))}
      ${r('Fagligt kontingent', x.unionDed, x.union > x.unionDed ? `betalt ${kr(x.union)} – fradrag højst ${kr(P.unionCap)}` : 'indberettes normalt automatisk')}${r('A-kasse', x.akasse, 'indberettes normalt automatisk')}${r('Andre fradrag', x.other)}
      </tbody></table><div class="muted" style="font-size:12px;margin-top:4px">Skatteværdi ca. <b>${kr(x.save)}</b> om året</div></div>`; };
  const renteSave = d => { const n = t.ps.length || 1; return sum(t.ps.map(p => renteVal(t.per[p].rente + d / n, P.rentVal) - renteVal(t.per[p].rente, P.rentVal))); };
  const loanRow = x => { const rcx = renteCheck(x, Y); return `<div class="idea" style="padding:7px 0;display:grid;grid-template-columns:1fr auto auto;gap:4px 10px;align-items:center"><span style="min-width:0"><b>${esc(x.l.name)}</b><div class="muted" style="font-size:12px">ydelse ${kr(x.ydelse)}/år · ${TAX_KIND[x.kind]} · ${x.owner === 'begge' ? 'begge' : esc(x.owner)}</div></span>
    <span class="num" style="white-space:nowrap;text-align:right">${x.rente == null ? '<span class="st-crit">rente mangler</span>' : '<b>' + kr(rcx ? rcx.exp : x.rente) + '/år</b>' + (rcx ? '<div class="st-warn" style="font-size:11.5px;font-weight:400">nyt tal</div>' : x.est ? `<div class="muted" style="font-size:11.5px;font-weight:400">${x.calc ? 'beregnet – ikke bekræftet' : `skøn ud fra ${Y - 1}`}</div>` : x.src ? `<div class="muted" style="font-size:11.5px;font-weight:400;max-width:140px;overflow:hidden;text-overflow:ellipsis">${esc(x.src)}</div>` : '')}</span>
    <button class="btn small ${x.rente == null ? 'primary' : 'ghost'}" data-act="taxLoan" data-l="${x.l.id}" data-y="${Y}">${x.rente == null ? 'Skriv rente' : 'Ret'}</button>${(rc => rc ? `<div class="muted" style="grid-column:1/-1;font-size:12.5px">Før angivet: ${kr(x.rente)}. Ydelsen i budgettet minus afdrag giver ${kr(rc.exp)}.${rc.diff > 0 ? ` Rettes det ikke, kan det give en restskat på ca. ${kr(Math.round(renteSave(rc.diff) / 100) * 100)}.` : ''}</div>` : '')(rcx)}</div>`; };
  const others = t.ty.other || [];
  return `<div class="card" id="taxCard"><h2 style="display:flex;gap:8px;align-items:center"><span style="flex:1">Forskudsopgørelse ${Y} ${stBadge(items.length - done, 'mangler', 'Alt tjekket')}</span><a class="btn small" href="https://skat.dk" target="_blank" rel="noopener">skat.dk ↗</a></h2>
    ${renteBox(t)}
    <div class="tiles t3 mini">${tile('Rentefradrag', kr(Math.round(tot('rente'))), 'værdi ca. ' + Math.round(sum(t.ps.map(p => renteVal(t.per[p].rente, P.rentVal))) / (tot('rente') || 1) * 100) + ' %')}${tile('Andre fradrag', kr(Math.round(tot('lig'))), 'a-kasse, kontingent, kørsel m.m.')}${tile('Skatteværdi i alt', kr(tot('save')), 'ca. pr. år for jer begge')}</div>
    ${t.rest ? (done === items.length ? `<p class="muted" style="font-size:12.5px;margin:10px 0 0">Restskat på ${kr(t.rest)} for ${t.restY} i budgettet – tjeklisten herunder er gennemgået ✓</p>` : `<div class="banner warn">Budgettet har en post med <b>restskat på ${kr(t.rest)}</b> for ${t.restY}. Det tyder på, at forskuddet var for lavt – gennemgå punkterne herunder, især løn og renter.</div>`) : ''}
    <h4 class="hide-m" style="margin:12px 0 2px">Tal til skat.dk</h4>${mFold('taxnum', 'Tal til skat.dk', `<div class="muted" style="font-size:12.5px">Beløb pr. person med Skats betegnelser. Fælles lån er delt ligeligt – ret fordelingen under lånet.</div>
    ${t.ps.map(personTable).join('')}`, done < items.length)}
    ${mFold('taxin', 'Lån, kørsel og andre fradrag', `<h4 style="margin:12px 0 2px">Lån og renter</h4><div class="muted" style="font-size:12.5px">Renten står i lånets årsoversigt eller i netbanken – kun renten (og bidrag på realkredit) giver fradrag, ikke afdrag.</div>
    ${t.loans.map(loanRow).join('') || '<p class="muted">Ingen lån med renter i budgettet.</p>'}
    ${(fr => fr.length ? `<div class="muted" style="font-size:12.5px;margin-top:4px">Rentefri – tæller ikke med: ${fr.map(({l}) => `${esc(l.name)} <button class="btn small ghost" data-act="taxFree" data-l="${l.id}" data-v="0">Fortryd</button>`).join(', ')}</div>` : '')(taxLoansAll(t.b).filter(({l}) => (t.td.noInterest || {})[l.id]))}
    <h4 style="margin:12px 0 2px">Kørsel til arbejde</h4>
    ${t.ty.commuteLater ? `<div class="muted" style="font-size:12.5px">Venter til årsopgørelsen for ${Y} – appen minder jer om det i marts ${Y + 1}. <button class="btn small ghost" data-act="taxLaterOff" data-y="${Y}">Udfyld nu i stedet</button></div>` : t.ps.map(p => { const cm = (t.ty.commute || {})[p]; return `<div class="idea" style="padding:7px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:170px"><b>${esc(p)}</b><div class="muted" style="font-size:12px">${cm && +cm.km ? `${fmt(cm.km)} km hver vej · ${fmt(cm.days)} arbejdsdage` : 'Ikke udfyldt'}</div></span><span class="num">${money(t.per[p].bef)}</span><button class="btn small ghost" data-act="taxCommute" data-p="${esc(p)}" data-y="${Y}">${cm ? 'Ret' : 'Udfyld'}</button></div>`; }).join('')}
    <h4 style="margin:12px 0 2px">Andre fradrag</h4>
    ${t.ty.otherLater ? `<div class="muted" style="font-size:12.5px">Håndværker- og servicefradrag m.m. venter til årsopgørelsen for ${Y} – appen minder jer om det i marts ${Y + 1}. <button class="btn small ghost" data-act="taxLater" data-k="otherLater" data-v="0" data-y="${Y}">Skriv ind nu i stedet</button></div>` : `<button class="btn small ghost" data-act="taxLater" data-k="otherLater" data-v="1" data-y="${Y}" style="margin-bottom:4px">Venter til årsopgørelsen</button>`}
    ${others.map((o, i) => `<div class="idea" style="padding:7px 0;display:flex;gap:10px;align-items:center"><span style="flex:1">${esc(o.name)} <span class="muted" style="font-size:12px">· ${esc(o.person === 'begge' ? 'begge' : o.person)}</span></span><span class="num">${kr(+o.amount || 0)}</span><button class="btn small ghost danger" data-act="taxOtherDel" data-i="${i}" data-y="${Y}">Fjern</button></div>`).join('')}
    <button class="btn small" data-act="taxOther" data-y="${Y}" style="margin-top:4px">+ Tilføj fradrag</button>`, fix || t.loans.some(x => x.rente == null))}
    ${done === items.length ? `<details class="fold" style="margin-top:14px"><summary>Tjekliste – alle ${items.length} punkter klaret ✓</summary>` : '<h4 style="margin:14px 0 2px">Tjekliste</h4>'}
    ${items.map(i => `<div class="idea" style="padding:6px 0;display:flex;gap:10px;align-items:center">${i.auto === false ? '<span style="width:18px;text-align:center" title="Krydses af automatisk">⚠</span>' : i.auto === true ? '<span style="width:18px;text-align:center">✅</span>' : `<input type="checkbox" data-act="${i.act || 'taxCheck'}" data-k="${i.k}" data-y="${Y}" ${i.done ? 'checked' : ''} style="width:18px;height:18px" aria-label="${esc(i.t)}">`}<span style="flex:1;${i.done ? 'color:var(--ink-3);text-decoration:line-through' : ''}">${esc(i.t)}</span></div>`).join('')}${done === items.length ? '</details>' : ''}
    <div class="muted" style="font-size:12.5px;margin:14px 0 4px">Upload forskudsopgørelsen for <b>jer begge</b> (I har hver jeres), lønsedler med ny løn eller lånenes renteoversigter. Claude læser dem samme aften kl. 19.33 og udfylder renterne.</div>
    ${docsHtml('skat-' + Y)}
    ${mFold('taxnote', 'Om beregningen', `<p class="muted" style="font-size:12.5px;margin:8px 0 0">Skatteværdien er et skøn (renter ca. ${Math.round(P.rentVal * 100)} % op til 50.000 kr pr. person og ca. ${Math.round((P.rentVal - .08) * 100)} % derover, øvrige fradrag ca. ${(P.ligVal * 100).toFixed(1).replace('.', ',')} %). Satser og lofter ændres hvert år – <button class="btn small ghost" data-act="taxParams">Ret satser</button></p>`)}</div>`;
}
function aarsTodo(Y){ const ty = (taxData().years || {})[Y] || {}; return [!(ty.result || {}).kind, ty.commuteLater && !Object.values(ty.commute || {}).some(c => +c.km), ty.otherLater && !(ty.other || []).length].filter(Boolean).length; }
function aarsBadge(Y){ const n = new Date(); return n.getFullYear() > Y + 1 || (n.getFullYear() === Y + 1 && n.getMonth() >= 2) ? stBadge(aarsTodo(Y), 'mangler', 'Klaret') : '<span class="badge stb">Kommer i marts ' + (Y + 1) + '</span>'; }
function aarsCard(Y){
  const t = taxCalc(Y), r = t.ty.result || {}, ch = t.ty.check || {};
  return `<div class="card" id="aarsCard"><h2>Årsopgørelse ${Y} ${aarsBadge(Y)}</h2>
    <p class="muted" style="margin:0 0 8px">Kommer på skat.dk i marts. Tjek at renter, kørsel og fradrag passer med tallene herunder, og upload <b>jeres begges</b> (I har hver jeres), så Claude kan sammenligne.</p>
    <div class="row2"><label class="field">Resultat<select class="inp" id="aaKind" data-y="${Y}"><option value="">–</option><option value="rest" ${r.kind === 'rest' ? 'selected' : ''}>Restskat</option><option value="over" ${r.kind === 'over' ? 'selected' : ''}>Overskydende skat</option></select></label>
    <label class="field">Beløb (kr)<input class="inp num" id="aaAmt" inputmode="decimal" value="${r.amount ? fmt(r.amount) : ''}"></label></div>
    <button class="btn small" data-act="aarsSave" data-y="${Y}" style="margin-top:6px">Gem resultat</button>
    ${r.kind === 'rest' && r.amount > 1000 ? `<div class="banner warn" style="margin-top:8px">Restskat på ${kr(r.amount)} – ret forskudsopgørelsen for ${Y + 1}, så det ikke sker igen.</div>` : ''}
    <h4 style="margin:12px 0 2px">Kørsel til arbejde ${Y}</h4>${t.ty.commuteLater ? `<div class="banner warn" style="margin:8px 0">I ventede med kørslen til årsopgørelsen – skriv den ind her og på skat.dk.</div>` : ''}
    ${t.ps.map(p => { const cm = (t.ty.commute || {})[p]; return `<div class="idea" style="padding:7px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:170px"><b>${esc(p)}</b><div class="muted" style="font-size:12px">${cm && +cm.km ? `${fmt(cm.km)} km hver vej · ${fmt(cm.days)} arbejdsdage` : 'Ikke udfyldt'}</div></span><span class="num">${t.per[p].bef ? kr(t.per[p].bef) : '–'}</span><button class="btn small ghost" data-act="taxCommute" data-p="${esc(p)}" data-y="${Y}">${cm ? 'Ret' : 'Udfyld'}</button></div>`; }).join('')}
    <h4 style="margin:12px 0 2px">Håndværker-, service- og andre fradrag ${Y}</h4>${t.ty.otherLater ? `<div class="banner warn" style="margin:8px 0">I ventede med håndværker- og servicefradrag til årsopgørelsen – skriv dem ind her og på skat.dk (kun arbejdsløn, ikke materialer).</div>` : ''}
    ${(t.ty.other || []).map((o, i) => `<div class="idea" style="padding:7px 0;display:flex;gap:10px;align-items:center"><span style="flex:1">${esc(o.name)} <span class="muted" style="font-size:12px">· ${esc(o.person === 'begge' ? 'begge' : o.person)}</span></span><span class="num">${kr(+o.amount || 0)}</span><button class="btn small ghost danger" data-act="taxOtherDel" data-i="${i}" data-y="${Y}">Fjern</button></div>`).join('')}
    <button class="btn small" data-act="taxOther" data-y="${Y}" style="margin-top:4px">+ Tilføj fradrag</button>
    <div class="idea" style="padding:6px 0;display:flex;gap:10px;align-items:center;margin-top:6px"><input type="checkbox" data-act="taxCheck" data-k="aars" aria-label="Årsopgørelsen er gennemgået" data-y="${Y}" ${ch.aars ? 'checked' : ''} style="width:18px;height:18px"><span style="flex:1">Årsopgørelsen er gennemgået og evt. rettet</span></div>
    ${docsHtml('skat-' + Y)}</div>`;
}
function taxView(){
  const Y = taxYear(), m = new Date().getMonth();
  return taxCard(Y) + (m >= 2 && m <= 5 ? aarsCard(Y - 1) : `<details class="fold card" style="padding:12px 16px"><summary>Årsopgørelse ${Y - 1} ${aarsBadge(Y - 1)}</summary>${aarsCard(Y - 1).replace(/^<div class="card" id="aarsCard"><h2>[\s\S]*?<\/h2>/, '<div id="aarsCard">')}</details>`);
}
function taxModal(kind, Y, key){
  const t = taxCalc(+Y), ps = t.ps;
  if (kind === 'loan'){ const x = t.loans.find(z => z.l.id === key); if (!x) return;
    openModal(`<h2>Renter – ${esc(x.l.name)}</h2><p class="muted" style="margin:0 0 10px">Skriv de forventede renter for ${Y} (inkl. bidrag på realkredit, ikke afdrag). De står i lånets årsoversigt, i netbanken eller i forskudsopgørelsen. Samlet ydelse i budgettet: ${kr(x.ydelse)}/år.</p>
      <div class="row2"><label class="field">Renter i ${Y} (kr)<input class="inp num" id="txR" inputmode="decimal" value="${x.rente != null && !x.est ? fmt(x.rente) : ''}" placeholder="${x.est ? fmt(x.rente) + ' (sidste år)' : ''}"></label>
      <label class="field">Type<select class="inp" id="txK">${Object.entries(TAX_KIND).map(([k, v]) => `<option value="${k}" ${x.kind === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
      <label class="chk" style="margin-top:8px"><input type="checkbox" id="txFree"><span>Rentefrit lån – skal ikke med i skatten (fx afbetaling uden renter)</span></label>
      <label class="field" style="margin-top:8px">Hvem står på lånet<select class="inp" id="txO"><option value="begge">Begge (deles ligeligt)</option>${ps.map(p => `<option ${x.owner === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label>
      <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="txGo">Gem</button></div>`, () => {
      MODAL_ACTS = { txGo(){ if ($('#txFree').checked){ saveTax(td => { td.noInterest = Object.assign({}, td.noInterest, {[key]: true}); }); closeModal(); render(); toast(x.l.name + ' tæller ikke med i skatten'); return; } const v = $('#txR').value.trim(); saveTax(td => { const ty = taxYearData(td, Y); ty.loans = ty.loans || {}; ty.loans[key] = Object.assign({}, ty.loans[key], {rente: v === '' ? null : Math.round(parseNum(v)), kind: $('#txK').value, owner: $('#txO').value, src: 'indtastet', date: todayStr()}); }); closeModal(); render(); } };
    }); }
  if (kind === 'commute'){ const cm = (t.ty.commute || {})[key] || {};
    openModal(`<h2>Kørsel – ${esc(key)}</h2><p class="muted" style="margin:0 0 10px">Befordringsfradrag gives for den del af den daglige tur-retur, der er over ${P_txt(t.P.kmLow)} km. Skriv afstanden én vej og antal arbejdsdage med kørsel i ${Y} (fuld tid er typisk ca. 216 dage).</p>
      <div class="row2"><label class="field">Km hver vej<input class="inp num" id="txKm" inputmode="decimal" value="${cm.km || ''}"></label><label class="field">Arbejdsdage<input class="inp num" id="txD" inputmode="decimal" value="${cm.days || 216}"></label></div>
      <p class="muted" id="txPrev" style="margin:8px 0 0"></p>
      <div class="acts"><button class="btn ghost danger" data-act="txClr">Ingen kørsel</button><button class="btn ghost" data-act="txLater">Venter til årsopgørelsen</button><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="txGo">Gem</button></div>`, sheet => {
      const P = t.P, prev = () => { const d = 2 * parseNum($('#txKm').value || '0'), n = parseNum($('#txD').value || '0'); const f = Math.round((Math.max(0, Math.min(d, P.kmMid) - P.kmLow) * P.kmA + Math.max(0, d - P.kmMid) * P.kmB) * n); $('#txPrev').innerHTML = d ? `Fradrag ca. <b>${kr(f)}</b> – skatteværdi ca. ${kr(f * P.ligVal)}` : ''; };
      sheet.addEventListener('input', prev); prev();
      MODAL_ACTS = { txGo(){ saveTax(td => { const ty = taxYearData(td, Y); ty.commute = ty.commute || {}; ty.commute[key] = {km: parseNum($('#txKm').value || '0'), days: parseNum($('#txD').value || '0')}; }); closeModal(); render(); },
        txClr(){ saveTax(td => { const ty = taxYearData(td, Y); ty.commute = ty.commute || {}; ty.commute[key] = {km: 0, days: 0}; }); closeModal(); render(); },
        txLater(){ saveTax(td => { const ty = taxYearData(td, Y); ty.commuteLater = true; }); closeModal(); render(); toast('Kørsel venter til årsopgørelsen for ' + Y); } };
    }); }
  if (kind === 'other'){
    openModal(`<h2>Andet fradrag ${Y}</h2>
      <label class="field">Hvad<input class="inp" id="txN" list="txNames" placeholder="fx Håndværkerfradrag – maler"></label><datalist id="txNames">${['Håndværkerfradrag (service)', 'Håndværkerfradrag (grøn istandsættelse)', 'Gaver til velgørenhed', 'Underholdsbidrag', 'Dobbelt husførelse'].map(x => `<option value="${x}">`).join('')}</datalist>
      <div class="row2" style="margin-top:8px"><label class="field">Fradrag (kr)<input class="inp num" id="txA" inputmode="decimal"></label><label class="field">Hvem<select class="inp" id="txP"><option value="begge">Begge (deles)</option>${ps.map(p => `<option>${esc(p)}</option>`).join('')}</select></label></div>
      <p class="muted" style="font-size:12.5px;margin:8px 0 0">Håndværkerfradrag er kun arbejdsløn (ikke materialer) og har et loft pr. person – tjek skat.dk.</p>
      <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="txGo">Tilføj</button></div>`, () => {
      MODAL_ACTS = { txGo(){ const n = $('#txN').value.trim(), a = parseNum($('#txA').value); if (!n || !a) return; saveTax(td => { const ty = taxYearData(td, Y); ty.other = (ty.other || []).concat({name: n, amount: Math.round(a), person: $('#txP').value}); }); closeModal(); render(); } };
    }); }
  if (kind === 'params'){ const P = taxP(), F = [['rentVal', 'Skatteværdi af renter (fx 0,33)'], ['ligVal', 'Skatteværdi af øvrige fradrag (fx 0,255)'], ['unionCap', 'Loft for fagligt kontingent (kr)'], ['kmA', 'Befordring kr/km, 25–120 km'], ['kmB', 'Befordring kr/km, over 120 km']];
    openModal(`<h2>Satser til skatteberegning</h2><p class="muted" style="margin:0 0 10px">Bruges kun til at vise cirka-tal i appen. Find de aktuelle satser på skat.dk.</p>
      ${F.map(([k, l]) => `<label class="field" style="margin-top:6px">${l}<input class="inp num" data-txp="${k}" inputmode="decimal" value="${String(P[k]).replace('.', ',')}"></label>`).join('')}
      <div class="acts"><button class="btn ghost" data-act="txReset">Standard</button><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="txGo">Gem</button></div>`, sheet => {
      MODAL_ACTS = { txGo(){ saveTax(td => { td.params = {}; $$('[data-txp]', sheet).forEach(i => { const v = parseNum(i.value); if (!isNaN(v) && v !== TAXP[i.dataset.txp]) td.params[i.dataset.txp] = v; }); }); closeModal(); render(); },
        txReset(){ saveTax(td => { td.params = {}; }); closeModal(); render(); } };
    }); }
}
const P_txt = v => fmt(v);
function taxReminders(){
  const out = [], n = new Date(), m = n.getMonth(), Y = taxYear(), t = taxCalc(Y), items = forskudItems(t), left = items.filter(i => !i.done).length;
  if ((m >= 10 || m === 0) && left) out.push(['🏛', `Forskudsopgørelsen for ${Y} er åben – ${left} punkt${left > 1 ? 'er' : ''} mangler i Skat-tjekket. Upload den også for jer begge`, 'href', '#ideer/taxCard']);
  if (m >= 2 && m <= 4){ const ty = (taxData().years[n.getFullYear() - 1] || {}); if (!(ty.check || {}).aars) out.push(['🏛', `Årsopgørelsen for ${n.getFullYear() - 1} er klar på skat.dk – tjek og upload jeres begges (I har hver jeres)`, 'href', '#ideer']);
    if (ty.otherLater && !(ty.other || []).length) out.push(['🏛', `Husk håndværker- og servicefradrag på årsopgørelsen for ${n.getFullYear() - 1} – I ventede med det til nu`, 'href', '#ideer']);
    if (ty.commuteLater && !Object.values(ty.commute || {}).some(c => +c.km)) out.push(['🏛', `Husk befordringsfradraget på årsopgørelsen for ${n.getFullYear() - 1} – I ventede med det til nu`, 'href', '#ideer']);
    const r = ty.result || {}; if (r.kind === 'rest' && +r.amount > 1000 && !((taxData().years[n.getFullYear()] || {}).check || {}).gemt) out.push(['🏛', `Restskat på ${kr(r.amount)} for ${n.getFullYear() - 1} – ret forskudsopgørelsen for ${n.getFullYear()}`, 'href', '#ideer']); }
  try { const txt = rentePersonsTxt(t); if (txt && (m >= 10 || m === 0 || t.loans.some(x => renteCheck(x, Y))) && t.loans.some(x => renteCheck(x, Y) || (x.est && x.calc))) out.push(['🏛', `Skriv renterne for ${Y} på forskudsopgørelsen (hver sin): ${txt}`, 'href', '#ideer/renteBox']); } catch (e){}
  return out;
}
function vIdeas(){
  const b = B(), c = calc(b), L = allLines(b);
  const sv = b.categories.filter(x => x.type === 'savings'), svT = sum(sv.map(x => sum(c.byCat[x.id])));
  const find = re => L.find(x => re.test(x.l.name));
  const kids = (b.categories.find(x => x.type === 'income')?.lines || []).filter(l => /børnepenge/i.test(l.name) && !/ekstra/i.test(l.name)).length;
  const ask = find(/aktie/i), uni = find(/dsr|fagforening/i), akasse = L.filter(x => /a-kasse/i.test(x.l.name));
  const ideas = [
    ['🗓', 'Fast årsrytme', `Gennemgå budgettet i november, opret næste år med “+ Nyt år”, og indhent forsikringstilbud 2 måneder før hovedforfald. Afstem budgetkontoen hver måned – så fanger I afvigelser tidligt.`],
    ['➕', 'Årets resultat skal gå i 0', `${creditAmt() ? `Minus i enkelte måneder dækkes af kassekreditten på ${kr(creditAmt())}` : 'Overtræk i enkelte måneder er OK'}, men årets resultat skal gå i 0, så startsaldoen bliver stående som buffer, og næste år ikke starter med et efterslæb. Efter hver afstemning regner appen året igen; afviger det mere end ${fmt(DEFICIT_LIMIT)} kr, foreslår den en justering af overførslerne fra næste måned. Årets resultat lige nu: ${(c.res >= 0 ? '+' : '') + kr(c.res)}.`],
    ['🧮', 'Afstem hver måned', `Brug fanen Afstem: ret posterne til bankens tal, tjek saldoen mod banken og markér måneden som afstemt. Afviger saldoen med højst 2 kr, bogføres det som regulering (afrunding). Ellers viser appen, hvor fejlen kan ligge – fx renter, en post der er trukket to gange eller i en anden måned. Appen husker budgettallet, så I kan se hvor I bruger mere end planlagt.`],
    ['📈', 'Opsparingsrate', `I sparer ${kr(svT)} op om året – ${Math.round(svT / Math.max(1, c.incT) * 100)} % af indtægterne på budgetkontoen. Sæt et mål for hver opsparing (ferie, efterskole, buffer) og læg overskud ved årets udgang ind på den, der giver mest.`],
    ['🧒', 'Børneopsparing', `${kids ? `Med ${kids} børn: ` : ''}På en børneopsparing kan der indsættes op til 6.000 kr. pr. barn om året (maks. 72.000 kr. i alt), og afkastet er skattefrit. Et frivilligt tilvalg: pengene er barnets og bundet i mindst 7 år, så de kan ikke bruges til efterskolen – tjek reglerne i banken.`],
    ['💹', 'Aktiesparekonto', `${ask ? esc(ask.l.name) + ': ' + kr(sum(ask.l.amounts)) + ' om året. ' : ''}På en aktiesparekonto beskattes afkastet med 17 % (lagerbeskatning), og indskudsloftet var 174.200 kr. i 2026. Loftet for 2027 er på vej op, men loven er ikke vedtaget endnu – tjek skat.dk, før I indbetaler. Sørg for at udnytte den, før I investerer i frie midler.`],
    ['🧾', 'Fradrag – tjek forskudsopgørelsen', `Fagforeningskontingent kan trækkes fra med op til 7.000 kr. om året${uni ? ` (${esc(uni.l.name)}: ${kr(sum(uni.l.amounts))})` : ''}. A-kassekontingent er ikke omfattet af loftet${akasse.length ? ` (I betaler ${kr(sum(akasse.map(x => sum(x.l.amounts))))})` : ''}. Tjek også befordringsfradrag og renteudgifter – og ret forskudsopgørelsen, så I undgår restskat.`],
    ['🏠', 'Realkreditlånet', `Bed Totalkredit/banken om et årligt tjek: kan lånet omlægges til en lavere rente eller et lån med lavere bidragssats? Selv små forskelle i bidrag betyder meget over mange år.`],
    ['⚡', 'El og opladning', `Flyt opvask, vask og opladning af elbilen til de billigste timer. Tjek jeres elaftale – en variabel timepris passer ofte godt til en husstand med elbil.`],
    ['🔁', 'Abonnementer', `Lav et årligt “abonnementstjek”: streaming, apps, webhotel, overvågning og medlemskaber. Opsig det I ikke har brugt de sidste 3 måneder – genaktivér hvis I savner det.`],
    ['🛡', 'Forsikringer samlet ét sted', `Pakkerabat ved at samle forsikringer hos ét selskab kan være stor – men sammenlign hele pakken. Spørg også om rabatter via fagforening og arbejdsgiver.`],
    ['👥', `Del appen med ${esc(adults()[1])}`, window.STANDALONE ? `Åbn appens adresse på den andens telefon og tryk ☁︎ Synk. Udfyld det samme brugernavn, repo og en adgangsnøgle (den samme, eller en ny til den anden). Så ser I de samme tal – og appen kan lægges på hjemmeskærmen.` : `Åbn appen på claude.ai, tryk “Del” og invitér den andens e-mail med adgangen “Kan redigere”. Så kan hun se og rette alt fra sin egen telefon. Bruger du appen alene, behøver du ikke gøre noget.`]
  ];
  return `<h1>Skat og idéer</h1><p class="sub">Forskudsopgørelse, årsopgørelse og generelle råd tilpasset jeres tal. Tjek altid de aktuelle regler hos skat.dk og jeres bank.</p>` + taxView() + `<div class="card"><details class="fold" ${store.get('ideas.open') === '1' ? 'open' : ''} id="ideasFold"><summary style="font-size:17px;font-weight:650">Gode idéer <span class="hint" style="font-weight:400;font-size:13px">${ideas.length} råd tilpasset jeres tal</span></summary>
    ${ideas.map(([i, t, p]) => `<div class="idea"><h3><span aria-hidden="true">${i}</span>${t}</h3><p>${p}</p></div>`).join('')}</details></div>
    <p class="muted" style="font-size:12.5px">Kilder: <a href="https://tax.dk/skat/fagforeningskontingent.htm" target="_blank" rel="noopener">tax.dk – fagforeningskontingent</a> · <a href="https://financer.dk/investering/aktiesparekonto/" target="_blank" rel="noopener">financer.dk – aktiesparekonto 2026</a> · <a href="https://fdm.dk/forsikringer/opsig-forsikring" target="_blank" rel="noopener">FDM – opsig forsikring</a></p>`;
}

/* ---------- IMPORT / EXPORT ---------- */
async function importExcel(file){
  try {
    if (!window.ExcelJS) await loadScript('exceljs.min.js');
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer());
    const ws = wb.worksheets[0]; if (!ws) throw new Error('Tomt regneark');
    const cv = v => { if (v == null) return null; if (typeof v === 'object'){ if (v instanceof Date) return null; if ('result' in v) return v.result ?? null; if ('formula' in v || 'sharedFormula' in v) return null; if (v.richText) return v.richText.map(t => t.text).join(''); if ('text' in v) return v.text; return null; } return v; };
    const rows = [];
    for (let r = 1; r <= ws.rowCount; r++){ const row = ws.getRow(r); const r15 = Array.from({length: 15}, (_, i) => cv(row.getCell(i + 1).value)); const nt = row.getCell(1).note || row.getCell(2).note; r15.push(nt ? (typeof nt === 'string' ? nt : (nt.texts || []).map(t => t.text).join('')).trim() : null); rows.push(r15); }
    const b = parseBudgetRows(rows);
    if (!b.categories.length) throw new Error('Fandt ingen kategorier');
    const y = String(b.year);
    const doIt = () => { S.years[y] = b; saveYear(y); S.year = y; store.set('budget.year', y); render(); toast(`Budget ${y} importeret: ${b.categories.length} kategorier`); };
    S.years[y] ? confirmModal(`Der findes allerede et budget for ${y}. Overskriv med Excel-filen?`, 'Overskriv', doIt) : doIt();
  } catch (e){ toast('Kunne ikke læse filen: ' + (e && e.message || 'ukendt fejl')); }
}
function parseBudgetRows(rows){
  const b = {year: new Date().getFullYear(), title: '', startBalance: 0, reconciled: '', categories: []};
  const isNum = v => typeof v === 'number' && isFinite(v);
  let cur = null, seenIncome = false, curNote = null; const ids = new Set();
  for (let r = 0; r < rows.length; r++){
    const row = rows[r] || []; const label = typeof row[0] === 'string' ? row[0].trim().replace(/\s+/g, ' ') : ''; curNote = typeof row[15] === 'string' ? row[15] : null;
    const vals = Array.from({length: 12}, (_, i) => row[i + 2]); const hasNum = vals.some(isNum);
    if (!label) continue;
    let m;
    if ((m = label.match(/budget for:?\s*(.*)/i)) && /personligt/i.test(label)){ b.title = m[1]; continue; }
    if ((m = label.match(/^budget for\s+(\d{4})/i))){ b.year = +m[1]; continue; }
    if ((m = label.match(/^afstemt den:?\s*(.*)/i))){ b.reconciled = m[1] || (row.find((v, i) => i > 0 && v) || ''); continue; }
    if (/^index/i.test(label)){ const v = row.slice(1).find(isNum); if (isNum(v)) b.startBalance = whole(v); continue; }
    if (/^(saldo|beregnet|månedlig|overføres|overskud)/i.test(label)) continue;
    if (/(i alt|^i alt)$/i.test(label)){ cur = null; continue; }
    if (!hasNum){
      const next = rows[r + 1] || []; const nl = typeof next[0] === 'string' ? next[0].trim() : '';
      const nextHasNum = Array.from({length: 12}, (_, i) => next[i + 2]).some(isNum);
      if (/^udgifter$/i.test(label)) { cur = null; continue; }
      if (cur){ addLine(cur, label, vals); continue; }
      const type = !seenIncome && /indtægt/i.test(label) ? 'income' : /forsikring/i.test(label) ? 'insurance' : /opsparing/i.test(label) ? 'savings' : /^lån/i.test(label) ? 'loan' : 'expense';
      if (type === 'income') seenIncome = true;
      let id = slug(label); while (b.categories.some(c => c.id === id)) id += '-2';
      cur = {id, name: label, type, lines: []}; b.categories.push(cur); continue;
    }
    if (cur) addLine(cur, label, vals);
  }
  function addLine(cat, label, vals){ let id = slug(label); while (ids.has(id)) id += '-2'; ids.add(id); const l = {id, name: label, amounts: vals.map(v => isNum(v) ? whole(v) : 0)}; if (/^(ekstra|restskat|renter|regulering)/i.test(label)) l.oneOff = true; if (curNote) l.note = curNote; cat.lines.push(l); }
  function rowLooksHeader(rows, i){ const row = rows[i] || []; return !Array.from({length: 12}, (_, k) => row[k + 2]).some(isNum); }
  b.categories = b.categories.filter(c => c.lines.length || c.type !== 'expense');
  return b;
}
function loadScript(src){ return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
const MHX = ['Jan.','Febr.','Marts','April','Maj','Juni','Juli','Aug.','Sept.','Okt.','Nov.','Dec.'];
function colL(i){ return String.fromCharCode(64 + i); } // 1->A
function buildBudgetSheet(wb, b){
  const c = calc(b);
  const ws = wb.addWorksheet('Budget ' + b.year, {views: [{state: 'frozen', ySplit: 5}],
    pageSetup: {paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '4:5', margins: {left: .4, right: .4, top: .5, bottom: .5, header: .3, footer: .3}}});
  ws.columns = [{width: 8.13}, {width: 23.5}, ...MHX.map(() => ({width: 9.13})), {width: 10.5}];
  const thin = {style: 'thin'}, ALL = {top: thin, left: thin, bottom: thin, right: thin};
  const put = (r, col, v, st = {}) => { const cell = ws.getCell(r, col); if (v !== undefined) cell.value = v;
    cell.font = {name: 'Arial', size: st.size || 10, bold: !!st.bold, color: {argb: st.color || 'FF000000'}};
    if (st.fill) cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: st.fill}};
    if (st.border) cell.border = st.border; if (st.align) cell.alignment = {horizontal: st.align, vertical: 'middle'}; if (st.numFmt) cell.numFmt = st.numFmt; return cell; };
  const F = (formula, result) => ({formula, result: Math.round((result || 0) * 100) / 100});
  const blankRow = r => { ws.mergeCells(r, 1, r, 15); };
  put(1, 1, `Personligt budget for: ${b.title || ''}`, {bold: true}); ws.mergeCells(1, 1, 1, 15);
  put(2, 1, `Afstemt den: ${recLabel(b) ? b.reconciled || '' : ''}`, {bold: true}); ws.mergeCells(2, 1, 2, 15);
  put(3, 1, `Budget for ${b.year}`, {bold: true}); ws.mergeCells(3, 1, 3, 15);
  MHX.forEach((h, i) => put(4, 3 + i, h, {align: 'center', border: {left: thin, right: thin}}));
  put(4, 15, 'I alt', {align: 'center', border: {left: thin, right: thin}});
  ws.getRow(5).height = 14.25; ws.getRow(6).height = 14.25;
  blankRow(6);
  let r = 7; const incTot = [], expTot = []; let expStarted = false;
  const lastExp = [...b.categories].reverse().find(x => x.type !== 'income');
  for (const cat of b.categories){
    const isInc = cat.type === 'income';
    if (isInc){ put(r, 1, cat.name, {size: 12, bold: true, border: {bottom: thin}}); ws.mergeCells(r, 1, r, 15); ws.getRow(r).height = 16.5; r++; }
    else {
      if (!expStarted){ put(r, 1, 'Udgifter', {size: 12, bold: true}); ws.mergeCells(r, 1, r, 15); ws.getRow(r).height = 16.5; r++; expStarted = true; }
      put(r, 1, cat.name, {bold: true, fill: 'FFEFEFEF', border: ALL}); put(r, 2, undefined, {fill: 'FFEFEFEF', border: ALL}); ws.mergeCells(r, 1, r, 2);
      for (let k = 3; k <= 15; k++) put(r, k, undefined, {border: {top: thin, bottom: thin, right: k === 15 ? thin : undefined}});
      ws.mergeCells(r, 3, r, 15); r++;
    }
    const first = r; const blanksForZero = isInc || cat === lastExp;
    for (const l of cat.lines){
      put(r, 1, l.name, {border: ALL}); put(r, 2, undefined, {border: ALL}); ws.mergeCells(r, 1, r, 2);
      l.amounts.forEach((v, m) => put(r, 3 + m, (+v || 0) === 0 && blanksForZero ? null : (+v || 0), {border: ALL}));
      put(r, 15, F(`SUM(C${r}:N${r})`, sum(l.amounts)), {border: ALL}); r++;
    }
    const last = r - 1;
    put(r, 1, isInc ? cat.name + ' i alt' : cat.name + ' i alt', {bold: true, border: ALL}); put(r, 2, undefined, {border: ALL}); ws.mergeCells(r, 1, r, 2);
    c.byCat[cat.id].forEach((v, m) => { const L = colL(3 + m); put(r, 3 + m, F(cat.lines.length ? `SUM(${L}${first}:${L}${last})` : '0', v), {bold: true, border: ALL}); });
    put(r, 15, F(`SUM(C${r}:N${r})`, sum(c.byCat[cat.id])), {bold: true, border: ALL});
    (isInc ? incTot : expTot).push(r); r++;
    blankRow(r); r++;
  }
  // summary
  const incR = r, expR = r + 1, resR = r + 2;
  const sumRow = (row, label, refs, vals, opts = {}) => {
    put(row, 1, label, {bold: true, border: ALL}); put(row, 2, undefined, {border: ALL}); ws.mergeCells(row, 1, row, 2);
    vals.forEach((v, m) => { const L = colL(3 + m); put(row, 3 + m, F(refs(L), v), {bold: true, border: ALL}); });
    put(row, 15, F(`SUM(C${row}:N${row})`, sum(vals)), {bold: true, border: ALL, color: opts.totColor});
  };
  sumRow(incR, 'Indtægter i alt', L => incTot.map(x => L + x).join('+') || '0', c.inc);
  sumRow(expR, 'Udgifter i alt', L => expTot.map(x => L + x).join('+') || '0', c.exp, {totColor: 'FFFF0000'});
  sumRow(resR, 'Overskud/underskud', L => `${L}${incR}-${L}${expR}`, c.inc.map((v, m) => v - c.exp[m]));
  ws.getCell(resR, 15).value = F(`O${incR}-O${expR}`, c.res);
  r = resR + 1; for (let k = 1; k <= 15; k++) put(r, k, undefined, {border: {top: thin}}); r++;
  const idxR = r; put(r, 1, 'Index = Januar', {bold: true, border: {bottom: thin}}); put(r, 2, undefined, {border: {bottom: thin}}); ws.mergeCells(r, 1, r, 2);
  put(r, 3, startOf(b), {border: {bottom: thin}}); for (let k = 4; k <= 6; k++) put(r, k, undefined, {border: {bottom: thin}}); r++;
  put(r, 1, 'Beregnet månedlig overførsel til budgetkontoen:', {bold: true, border: {top: thin, left: thin}}); ws.mergeCells(r, 1, r, 5);
  put(r, 6, F(`+O${expR}/12`, c.expT / 12), {bold: true, numFmt: '#,##0', border: {top: thin}}); r++;
  put(r, 1, 'Månedlig gennemsnitlig overførsel p.t.:', {color: 'FF999999', border: {left: thin}}); ws.mergeCells(r, 1, r, 5);
  put(r, 6, F(`O${incR}/12`, c.incT / 12), {color: 'FF999999', numFmt: '#,##0'}); r++;
  put(r, 1, undefined, {border: {left: thin, bottom: thin}}); for (let k = 2; k <= 6; k++) put(r, k, undefined, {border: {bottom: thin}}); r++;
  put(r, 1, `Overføres til januar ${+b.year + 1}`, {bold: true, border: {top: thin, left: thin, bottom: thin}}); ws.mergeCells(r, 1, r, 5);
  put(r, 6, F(`N5+N${incR}-N${expR}`, c.endBal), {numFmt: '#,##0', border: ALL});
  // saldo row
  put(5, 1, 'Saldo', {bold: true, fill: 'FFEFEFEF'}); put(5, 2, undefined, {fill: 'FFEFEFEF', border: {right: thin}}); ws.mergeCells(5, 1, 5, 2);
  for (let m = 0; m < 12; m++){ const L = colL(3 + m), P = colL(2 + m);
    put(5, 3 + m, F(m === 0 ? `C${idxR}` : `${P}5+${P}${incR}-${P}${expR}`, c.start[m]), {fill: 'FFEFEFEF', border: {left: thin, right: thin}}); }
  put(5, 15, undefined, {fill: 'FFEFEFEF', border: {left: thin}});
  return ws;
}
function buildRecSheet(wb, b){
  const ws = wb.addWorksheet('Afstemning ' + b.year, {views: [{state: 'frozen', ySplit: 4, xSplit: 2}], pageSetup: {paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0}});
  ws.columns = [{width: 18}, {width: 32}, ...MHX.map(() => ({width: 9.13})), {width: 11}];
  const thin = {style: 'thin'}, ALL = {top: thin, left: thin, bottom: thin, right: thin};
  const font = (o = {}) => ({name: 'Arial', size: o.size || 10, bold: !!o.bold, color: {argb: o.color || 'FF000000'}});
  ws.getCell('A1').value = `Afstemning ${b.year} – faktisk minus budget`; ws.getCell('A1').font = font({bold: true, size: 12});
  ws.getCell('A2').value = `Afstemte måneder er markeret med ✓. For udgifter betyder plus, at der er brugt mere end budgetteret. Afstemt den: ${recLabel(b) ? b.reconciled || '' : ''}`; ws.getCell('A2').font = font({color: 'FF666666'});
  const hdr = ['Kategori', 'Post', ...MHX.map((h, m) => h + (isRec(b, m) ? ' ✓' : '')), 'I alt'];
  hdr.forEach((h, i) => { const cell = ws.getCell(4, i + 1); cell.value = h; cell.font = font({bold: true}); cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FFEFEFEF'}}; cell.border = ALL; cell.alignment = {horizontal: i > 1 ? 'center' : 'left'}; });
  let r = 5, any = false;
  for (const cat of b.categories) for (const l of cat.lines){
    if (!l.plan) continue;
    const devs = l.amounts.map((v, m) => isRec(b, m) && l.plan[m] != null ? (+v || 0) - (+l.plan[m] || 0) : null);
    if (!devs.some(d => d)) continue; any = true;
    const row = [cat.name, l.name, ...devs.map(d => d || null), {formula: `SUM(C${r}:N${r})`, result: sum(devs.map(d => d || 0))}];
    row.forEach((v, i) => { const cell = ws.getCell(r, i + 1); cell.value = v; cell.border = ALL; cell.numFmt = '+#,##0;-#,##0;0';
      const val = typeof v === 'number' ? v : (v && v.result) || 0; const bad = cat.type === 'income' ? val < 0 : val > 0;
      cell.font = font({bold: i === 14, color: i > 1 && val ? (bad ? 'FFCC0000' : 'FF0A7A0A') : 'FF000000'}); });
    r++;
  }
  if (!any){ ws.getCell(r, 1).value = 'Ingen afvigelser i de afstemte måneder.'; ws.getCell(r, 1).font = font({color: 'FF666666'}); }
  return ws;
}
function exportModal(){
  const ys = Object.keys(S.years).sort(); const hasPlan = y => S.years[y].categories.some(c => c.lines.some(l => l.plan && l.plan.some(v => v != null)));
  openModal(`<h2>Download budget som Excel</h2><p class="muted" style="margin:0 0 12px">Arket stilles op som jeres oprindelige budgetark – med Saldo-række, kategorier, I alt-rækker, formler og nøgletal nederst. Det kan åbnes i Excel, Numbers og Google Sheets.</p>
    <h4 style="margin:0 0 6px;font-size:13px">År (ét ark pr. år)</h4>
    ${ys.map(y => `<label class="chk"><input type="checkbox" data-exy="${y}" ${y === S.year ? 'checked' : ''}><span>Budget ${y}</span></label>`).join('')}
    <label class="chk" style="margin-top:8px"><input type="checkbox" id="exRec" ${ys.some(hasPlan) ? 'checked' : ''}><span>Tilføj ark med afstemning (afvigelser mellem faktisk og budget)</span></label>
    <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="exGo">Download</button></div>`, sheet => {
    MODAL_ACTS = { async exGo(btn){
      const sel = $$('[data-exy]', sheet).filter(i => i.checked).map(i => i.dataset.exy); if (!sel.length){ toast('Vælg mindst ét år'); return; }
      const withRec = $('#exRec').checked; btn.disabled = true; btn.textContent = 'Laver fil…';
      try {
        if (!window.ExcelJS) await loadScript('exceljs.min.js');
        const wb = new ExcelJS.Workbook(); wb.creator = 'Familiebudget'; wb.created = new Date();
        sel.forEach(y => buildBudgetSheet(wb, S.years[y]));
        if (withRec) sel.filter(hasPlan).forEach(y => buildRecSheet(wb, S.years[y]));
        const buf = await wb.xlsx.writeBuffer();
        const name = `Budget ${sel.length > 1 ? sel[0] + '-' + sel[sel.length - 1] : sel[0]}.xlsx`;
        closeModal();
        try { await S.dl.save({filename: name, data: new Uint8Array(buf)}); toast('Excel-filen er gemt ✓'); }
        catch (e){ if (e && e.code !== 'declined') toast('Kunne ikke gemme filen'); }
      } catch (e){ btn.disabled = false; btn.textContent = 'Download'; toast('Kunne ikke lave Excel-filen'); }
    } };
  });
}

function backupData(){ return {format: 'familiebudget-backup', version: 1, exported: new Date().toISOString(), years: S.years, ins: S.ins, hh: S.hh, sv: S.sv, quotes: S.quotes, goals: S.goals, rules: S.rules, docs: S.docs, insrev: S.insrev, review: S.review, charging: S.chg, finds: S.finds, loans: S.loans, wealth: S.wealth}; }
async function importBackup(file){
  let d;
  try { d = JSON.parse(await file.text()); } catch (e){ toast('Filen kunne ikke læses'); return; }
  if (d && d.app === 'familiebudget' && d.docs){ // datafil fra GitHub-synk
    const o = {years: {}, quotes: {}};
    for (const [path, v] of Object.entries(d.docs)){ if (!v || v.deleted) continue; const [col, id] = path.split('/');
      if (col === 'budgets') o.years[id] = v.data; else if (col === 'quotes') o.quotes[id] = v.data; else if (path === 'insurance/meta') o.ins = v.data; else if (path === 'settings/household') o.hh = v.data; else if (path === 'savings/status') o.sv = v.data; else if (path === 'settings/goals') o.goals = v.data; else if (path === 'settings/bankrules') o.rules = v.data; else if (path === 'docs/index') o.docs = v.data; else if (path === 'settings/insreview') o.insrev = v.data; else if (path === 'insurance/review') o.review = v.data; else if (path === 'settings/charging') o.charging = v.data; else if (path === 'settings/pricefinds') o.finds = v.data; else if (path === 'settings/loans') o.loans = v.data; }
    d = Object.assign({format: 'familiebudget-backup'}, o);
  }
  if (d && d.format === 'familiebudget-backup' && !d.years && (d.charging || d.finds)) d.years = {};
  if (!d || d.format !== 'familiebudget-backup' || !d.years){ toast('Det er ikke en sikkerhedskopi fra Familiebudget'); return; }
  const ys = Object.keys(d.years).sort();
  confirmModal(`Gendan sikkerhedskopien med ${ys.length ? 'budget ' + ys.join(', ') : d.charging ? 'ladedata (' + Object.keys(d.charging.months || {}).length + ' måneder)' : 'ingen budgetter'}? Eksisterende år med samme årstal bliver overskrevet.`, 'Gendan', async () => {
    for (const y of ys){ S.years[y] = d.years[y]; saveYear(y); }
    if (d.ins){ S.ins = d.ins; saveIns(); } if (d.hh){ S.hh = d.hh; saveHH(); } if (d.sv){ S.sv = d.sv; saveSv(); }
    if (d.finds && d.finds.items){ S.finds = {items: Object.assign({}, (S.finds || {}).items, d.finds.items)}; saveFinds(); }
    if (d.charging && d.charging.months){ S.chg = Object.assign({}, S.chg, d.charging, {months: Object.assign({}, (S.chg || {}).months, d.charging.months)}); saveChg(); }
    if (d.loans){ S.loans = d.loans; saveLoans(); }
    if (d.wealth && d.wealth.snaps){ S.wealth = {snaps: Object.assign({}, (S.wealth || {}).snaps, d.wealth.snaps)}; saveWealth(); }
    if (d.insrev){ S.insrev = d.insrev; saveInsrev(); } if (d.review){ S.review = d.review; saveReview(); }
    if (d.goals){ S.goals = d.goals; saveGoals(); } if (d.rules){ S.rules = d.rules; saveRules(); } if (d.docs){ S.docs = d.docs; saveDocs(); }
    for (const q of Object.values(d.quotes || {})){ S.quotes[q.id] = q; await saveQuote(q); }
    if (ys.length){ S.year = ys.includes(S.year) ? S.year : ys[ys.length - 1]; store.set('budget.year', S.year); }
    if (S.dbState !== 'ok' && S.db) S.dbState = 'ok';
    render(); toast('Sikkerhedskopien er gendannet ✓');
  });
}

function confirmInline(btn){ if (btn.dataset.sure){ return true; } btn.dataset.sure = '1'; btn.textContent = 'Slet for altid?'; setTimeout(() => { if (btn.isConnected){ delete btn.dataset.sure; btn.textContent = 'Slet'; } }, 4000); return false; }

/* ---------- modal & toast ---------- */
let MODAL_ACTS = {};
function openModal(html, mount, wide){
  const sh = $('#sheet'); MODAL_ACTS = {}; sh.className = 'sheet' + (wide ? ' wide' : ''); sh.innerHTML = html;
  $('#modal').classList.remove('hidden'); document.body.style.overflow = 'hidden';
  const fresh = sh.cloneNode(true); sh.replaceWith(fresh); // drop old listeners
  mount && mount(fresh);
  const f = fresh.querySelector('input:not([type=checkbox]),select'); if (f && innerWidth > 640) setTimeout(() => f.focus(), 30);
}
function closeModal(){ $('#modal').classList.add('hidden'); document.body.style.overflow = ''; MODAL_ACTS = {}; }
function confirmModal(text, okLabel, ok){
  openModal(`<h2>Er du sikker?</h2><p>${text}</p><div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="cfOk">${okLabel}</button></div>`, () => { MODAL_ACTS = {cfOk(){ closeModal(); ok(); }}; });
}
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('click', e => { document.querySelectorAll('details.menu[open]').forEach(d => { if (!d.contains(e.target) || e.target.closest('.menu-pop [data-act]')) d.removeAttribute('open'); }); });
let toastT; function toast(t){ const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }

/* ---------- tema: automatisk / lys / mørk (v74) ---------- */
function curTheme(){ const t = store.get('fb.theme'); return t === 'light' || t === 'dark' ? t : 'auto'; }
function setTheme(v){
  v = v === 'light' || v === 'dark' ? v : 'auto';
  store.set('fb.theme', v);
  if (v === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = v;
  toast(v === 'auto' ? 'Følger telefonens indstilling' : v === 'light' ? 'Lys visning' : 'Mørk visning');
}
function themeSeg(){ const c = curTheme(); return `<div class="theme-seg" role="group" aria-label="Udseende">${[['auto','Automatisk'],['light','Lys'],['dark','Mørk']].map(([v,n]) => `<button class="btn small" data-act="theme" data-v="${v}" aria-pressed="${c === v}">${n}</button>`).join('')}</div>`; }
/* ---------- actions ---------- */
const ACTS = {
  seg(t){ segShow(t.dataset.k + ':' + t.dataset.v); },
  moreTabs(){ const tc = tabCounts();
    openModal(`<h2>Mere</h2><div class="morelist">${TABS.filter(t => !TAB_MAIN.includes(t[0])).map(([id, n]) => `<button class="mrow" data-tab="${id}" ${S.tab === id ? 'aria-current="page"' : ''}><span class="tico"><svg viewBox="0 0 24 24">${ICONS[id]}</svg></span><span style="flex:1">${n}</span>${tc[id] ? `<b class="badge warn">${tc[id]} at gøre</b>` : ''}</button>`).join('')}</div>
      ${themeSeg()}${window.FB_VERSION ? `<p class="sub" style="margin:10px 0 0">Version ${esc(window.FB_VERSION)}</p>` : ''}<div class="acts"><button class="btn" data-act="close">Luk</button></div>`, sh => { MODAL_ACTS = {}; }); },
  theme(t){ setTheme(t.dataset.v); const sh = document.getElementById('sheet'); if (sh) sh.querySelectorAll('.theme-seg .btn').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === curTheme()))); },
  themeModal(){ openModal(`<h2>Udseende</h2><p class="sub" style="margin:0">Vælg lys eller mørk visning. "Automatisk" følger telefonens indstilling.</p>${themeSeg()}<div class="acts"><button class="btn" data-act="close">Luk</button></div>`, sh => { MODAL_ACTS = {}; }); },
  close: closeModal,
  newYear: newYearModal,
  toggleCat(t, e){ if (e.target.closest('[data-act="editCat"]')) return; const id = t.dataset.c; closedCats.has(id) ? closedCats.delete(id) : closedCats.add(id); store.set('budget.closed', JSON.stringify([...closedCats])); t.closest('.cat').classList.toggle('closed'); const fb = $('[data-act="foldCats"]'); if (fb) fb.textContent = foldTxt(B()); },
  foldCats(t){ const b = B(), open = b.categories.some(c => !closedCats.has(c.id)); b.categories.forEach(c => open ? closedCats.add(c.id) : closedCats.delete(c.id)); store.set('budget.closed', JSON.stringify([...closedCats])); t.textContent = foldTxt(b); refreshList(); },
  editCat(t){ catModal(t.dataset.c); }, addCat(){ catModal(); },
  editLine(t){ lineModal(t.dataset.c, t.dataset.l); }, addLine(t){ lineModal(t.dataset.c); },
  import(){ $('#fileIn').click(); }, export: exportModal,
  ai: askClaude,
  insEdit(t){ insEditModal(t.dataset.l); }, editQuote(t){ quoteModal(t.dataset.id, t.dataset.co); }, useQuote(t){ const q = S.quotes[t.dataset.id]; policyModal({replace: q.lineId, company: q.company, price: Math.round(q.yearly / 12 + (+q.monthlyFee || 0)), deductible: q.deductible, quote: q.id}); },
  policy(t){ policyModal({replace: t.dataset.l != null ? t.dataset.l : ''}); },
  syncReview: syncReviewModal,
  gotoYearReview(t){ S.year = t.dataset.y; store.set('budget.year', S.year); S.tab = 'budget'; history.replaceState(null, '', '#budget'); render(); syncReviewModal(); },
  startManual(){ const b = B(); b.startBalance = startOf(b); b.startAuto = false; saveYear(); render(); },
  startAuto(){ const b = B(); b.startAuto = true; saveYear(); render(); },
  async copyGen(){ const ta = $('#genText'); try { await navigator.clipboard.writeText(ta.value); toast('Kopieret ✓'); } catch (e){ ta.focus(); ta.select(); toast('Markeret – tryk Kopiér'); } },
  addSv(){
    openModal(`<h2>Egen besparelse</h2><label class="field" style="margin-top:12px">Hvad<input class="inp" id="msT" placeholder="fx Skiftet elselskab"></label>
      <label class="field" style="margin-top:10px">Beskrivelse<textarea class="inp" id="msD"></textarea></label>
      <label class="field" style="margin-top:10px">Besparelse pr. år (kr)<input class="inp num" id="msP" inputmode="decimal"></label>
      <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Annuller</button><button class="btn primary" data-act="msSave">Gem</button></div>`, () => {
      MODAL_ACTS = { msSave(){ const t = $('#msT').value.trim(); if (!t) return; const p = parseNum($('#msP').value); S.sv.items['manual:' + uid()] = {title: t, text: esc($('#msD').value.trim()), pot: p, status: 'gennemfoert', realized: p, updated: new Date().toISOString().slice(0, 10)}; saveSv(); closeModal(); render(); } };
    });
  },
  delSv(t){ delete S.sv.items[t.dataset.id]; saveSv(); render(); },
  applyRaise: raiseModal,
  renterApply(t){ const y = t.dataset.y, b = S.years[y]; if (!b) return; const ip = creditInterestPlan(b); if (!ip) return;
    ip.line.amounts = ip.out.slice(); saveYear(y); render(); toast(`Renter ${kr(ip.tot)} lagt ind i ${y} ✓`); },
  known(){ knownModal(); }, code(){ codeModal(); }, finds(){ findsModal(); },
  gotoYear(t){ S.year = t.dataset.y; store.set('budget.year', S.year); S.tab = 'budget'; history.replaceState(null, '', '#budget'); render(); },
  draftOk(){ const b = B(); delete b.draft; saveYear(); render(); toast('Budget ' + b.year + ' er godkendt'); },
  saldoRaise(t){ const y = t.dataset.y, b = S.years[y], sc = saldoCheck(b); if (!sc || sc.ok || !sc.tl.length) return;
    if (!confirm(`Hæv ${sc.tl.map(l => l.name).join(' og ')} med ${kr(sc.per)} i ${sc.minM ? 'januar–' + MONL[sc.minM] : 'januar'} ${y}?`)) return;
    sc.tl.forEach(l => { for (let m = 0; m <= sc.minM; m++) l.amounts[m] = (+l.amounts[m] || 0) + sc.per; }); saveYear(y); render(); toast('Overførslerne i ' + y + ' er hævet – husk at rette dem i netbanken'); },
  efsEdit(){ efsModal(); },
  loanEdit(t){ loanModal(t.dataset.l); },
  loanSeen(){ S.loans = Object.assign({lines: {}}, S.loans); S.loans.check = Object.assign({}, S.loans.check, {seen: (S.loans.check || {}).date}); saveLoans(); render(); },
  history(){ if (window.FBHistory) window.FBHistory(); },
  keyExp(){ closeModal(); if (window.FBKeySetup) window.FBKeySetup(); },
  goPapers(){ const cy = String(new Date().getFullYear()); if (S.years[cy] && S.year !== cy){ S.year = cy; store.set('budget.year', S.year); } goCard('oversigt', 'paperCard'); },
  goWealth(){ goCard('besparelser', 'wealthCard'); setTimeout(wealthModal, 80); },
  wealthEdit(){ wealthModal(); },
  carLoanEdit(){ carLoanModal(); },
  kidSaveEdit(){ kidSaveModal(); },
  async wheelIcs(){ if (!S.dl) return; try { await S.dl.save({filename: 'familiens-aarshjul.ics', data: new Blob([buildIcs()], {type: 'text/calendar'})}); toast('Kalenderfilen er gemt – åbn den for at lægge datoerne i jeres kalender'); } catch (e){ if (!e || e.code !== 'declined') toast('Kunne ikke gemme filen'); } },
  readNow(){ S.req = Object.assign({}, S.req, {readDocs: new Date().toISOString(), by: 'app'}); saveReq(); render(); toast('Bestilt – Claude læser dokumenterne ' + readWhen()); },
  goLoanDocs(){ goCard('besparelser', 'loanCard'); setTimeout(() => { const c = document.getElementById('loanCard'); const f = c && c.querySelector('details.fold'); if (f) f.open = true; }, 80); },
  goEnd(){ const cy = String(new Date().getFullYear()); if (S.years[cy] && S.year !== cy){ S.year = cy; store.set('budget.year', S.year); } goCard('oversigt', 'endCard'); },
  efsApply(t){ const x = +t.dataset.v, y = t.dataset.y, b = S.years[y], hit = b && efsLine(b); if (!hit || !x) return;
    confirmModal(`Læg ${kr(x)} ekstra pr. måned ind på ${hit.l.name} i ${y}? Afstemte måneder ændres ikke.`, 'Læg ind', () => {
      for (let m = 0; m < 12; m++) if (!isRec(b, m)) hit.l.amounts[m] = (+hit.l.amounts[m] || 0) + x; saveYear(y); render(); toast('Lagt ind i ' + y + ' – husk at rette overførslen i netbanken'); }); },
  draftRedo(){ const y = B().year; S.year = String(+y - 1); store.set('budget.year', S.year); render(); newYearModal(); },
  draftDel(){ const y = String(B().year); confirmModal(`Slet udkastet til ${y}? Det laves ikke automatisk igen – du kan selv oprette det med "+ Nyt år".`, 'Slet', () => { delete S.years[y]; delYearDoc(y); S.hh.draftSkip = (S.hh.draftSkip || []).concat(+y); saveHH(); pickYear(); render(); }); },
  simGo(){ jumpTo('simCard'); },
  simPick(t){ simState().L = t.dataset.id; store.set('budget.sim', JSON.stringify(S.sim)); simDraw(); const c = $('#simCard'); if (c) c.scrollIntoView({behavior: 'smooth', block: 'start'}); }, simReset(){ S.sim = {}; store.set('budget.sim', '{}'); simDraw(); },
  chgAdd(t){ chgModal(t && t.dataset ? t.dataset.k : null); }, chgParams(){ chgParamsModal(); },
  provEdit(t){ provModal(t && t.dataset ? t.dataset.id || null : null, t && t.dataset ? t.dataset.cat || 'lade' : 'lade'); },
  telMarket(){ S.req = Object.assign({}, S.req, {telMarket: new Date().toISOString(), by: 'app'}); saveReq(); const op = telOpen(); render(); telReopen(op); toast('Bestilt – Claude finder aktuelle priser ' + readWhen()); },
  telSimGo(){ const c = $('#telSimCard'); if (c) c.scrollIntoView({behavior: 'smooth', block: 'start'}); },
  telSimReset(){ S.telSim = {}; telSimSave(); telSimDraw(); },
  telSimPick(t){ const s = telSimState(); s.p = t.dataset.i === 'cur' ? {} : Object.fromEntries(t.dataset.i.split('|').map(x => [x.slice(0, x.indexOf(':')), x.slice(x.indexOf(':') + 1)])); telSimSave(); telSimDraw(); const c = $('#telSimOut'); if (c) c.scrollIntoView({behavior: 'smooth', block: 'start'}); },
  telEdit(t){ telModal(t && t.dataset ? t.dataset.id || null : null); },
  telLine(t){ telLineModal(t.dataset.id); },
  telSvcEdit(t, e){ if (e) e.preventDefault(); telSvcModal(t.dataset.id); },
  telNeed(t){ const id = t.dataset.id, s = Object.assign({}, ((S.tel || {}).svc || {})[id]); s.need = t.checked; s.by = 'app'; const op = telOpen(); telPut('svc', id, s); render(); telReopen(op.concat('telNeeds')); },
  provMarket(){ S.req = Object.assign({}, S.req, {chgMarket: new Date().toISOString(), by: 'app'}); saveReq(); const op = [...document.querySelectorAll('.provbox[open]')].map(b => b.id); render(); setTimeout(() => op.forEach(i => { const b = $('#' + i); if (b) b.open = true; }), 50); toast('Bestilt – Claude finder aktuelle markedspriser ' + readWhen()); },
  chgKnown(t){ const hit = findLineIn(B(), t.dataset.l); if (!hit) return; const v = +t.dataset.v; hit.l.next = {year: +S.year + 1, kind: 'amt', val: v, from: 1}; saveYear(); render(); toast(`${hit.l.name}: ${fmt(v)} kr/md i ${+S.year + 1} er noteret`); },
  yearReport(t){ const y = (t && t.dataset && t.dataset.y) || reportYear(); const yb = S.years[y]; if (yb && String(y) !== String(S.year) && !yb.reportSeen){ yb.reportSeen = true; saveYear(y); } yearReport(y); },
  cleanup(){ cleanupModal(); }, children(){ childrenModal(); },
  useNoteEnd(t){ const hit = findLineIn(B(), t.dataset.l); if (!hit) return; hit.l.endDate = t.dataset.v; applyEndToYear(B(), hit.l); propagateEnd(hit.l); saveYear(); render(); toast('Slutdato sat: ' + ymLabel(t.dataset.v)); },
  childEnd(t){ const hit = findLineIn(B(), t.dataset.l); if (!hit) return; hit.l.endDate = t.dataset.v; applyEndToYear(B(), hit.l); propagateEnd(hit.l); saveYear(); render(); toast(hit.l.name + ' slutter efter ' + ymLabel(t.dataset.v) + ' – ret i posten, hvis datoen ikke passer'); },
  bufferEdit(){ bufferModal(); }, coverEdit(){ coverModal(); },
  coverOk(t){ const k = t.dataset.k, off = t.dataset.v === '0'; const note = off ? '' : (prompt('Kort note (valgfri), fx hvorfor det ikke er dobbelt:') || ''); const cd = coverData(); cd.ok = Object.assign({}, cd.ok); if (off) delete cd.ok[k]; else cd.ok[k] = {note: note.trim(), date: todayStr()}; S.ins = Object.assign({}, S.ins, {cover: cd}); saveIns(); render(); },
  taxLoan(t){ taxModal('loan', t.dataset.y, t.dataset.l); }, taxCommute(t){ taxModal('commute', t.dataset.y, t.dataset.p); }, taxOther(t){ taxModal('other', t.dataset.y); }, taxParams(){ taxModal('params', taxYear()); },
  taxFree(t){ saveTax(td => { td.noInterest = Object.assign({}, td.noInterest); if (t.dataset.v === '0') delete td.noInterest[t.dataset.l]; else td.noInterest[t.dataset.l] = true; }); render(); },
  taxLater(t){ const k = t.dataset.k; saveTax(td => { const ty = taxYearData(td, t.dataset.y); if (t.dataset.v === '1') ty[k] = true; else delete ty[k]; }); render(); },
  taxLaterOff(t){ saveTax(td => { delete taxYearData(td, t.dataset.y).commuteLater; }); render(); },
  taxOtherDel(t){ saveTax(td => { const ty = taxYearData(td, t.dataset.y); ty.other = (ty.other || []).filter((_, i) => i !== +t.dataset.i); }); render(); },
  renteUse(t){ const Y = +t.dataset.y, c = taxCalc(Y); saveTax(td => { const ty = taxYearData(td, Y); ty.loans = Object.assign({}, ty.loans); c.loans.forEach(x => { const v = expRente(x.l, Y); if (v == null) return; ty.loans[x.l.id] = Object.assign({}, ty.loans[x.l.id], {rente: v, kind: x.kind, owner: x.owner, src: 'beregnet', date: todayStr()}); }); }); render(); toast('Renterne for ' + Y + ' er rettet her i appen'); },
  taxCheck(t){ const k = t.dataset.k, on = t.checked; saveTax(td => { const ty = taxYearData(td, t.dataset.y); ty.check = Object.assign({}, ty.check); if (on) ty.check[k] = todayStr(); else delete ty.check[k]; }); render(); },
  aarsSave(t){ const y = t.dataset.y, kd = $('#aaKind').value, a = parseNum($('#aaAmt').value || '0'); saveTax(td => { const ty = taxYearData(td, y); ty.result = kd ? {kind: kd, amount: Math.round(a || 0), date: todayStr()} : null; }); render(); toast('Resultat gemt ✓'); },
  trDone(t){ const k = t.dataset.y; S.hh = Object.assign({}, S.hh, {trDone: Object.assign({}, S.hh.trDone, {[k]: todayStr()})}); saveHH(); render(); toast('Markeret som rettet i banken ✓'); },
  trUndo(t){ const k = t.dataset.y, d = Object.assign({}, S.hh.trDone); delete d[k]; S.hh = Object.assign({}, S.hh, {trDone: d}); saveHH(); render(); toast('Markeringen er fjernet'); },
  remOpen(){ remindersModal(); },
  goYE(){ const st = yearEndState(); if (st && S.year !== String(st.y) && S.year !== String(st.y + 1)){ S.year = String(st.y); store.set('budget.year', S.year); } goCard('oversigt', 'yeCard'); },
  surplusMove(t){ surplusModal(t.dataset.y || S.year); },
  surplusDone(t){ const y = t.dataset.y || S.year, r = (S.hh.surplus || {})[y]; if (!r) return; S.hh = Object.assign({}, S.hh, {surplus: Object.assign({}, S.hh.surplus, {[y]: Object.assign({}, r, {done: true, doneDate: todayStr()})})}); saveHH(); render(); toast('Overførslen er markeret som gjort ✓'); },
  yeCheck(t){ const y = t.dataset.y, k = t.dataset.k, ye = Object.assign({}, S.hh.yearEnd), cur = Object.assign({}, ye[y]); if (t.checked) cur[k] = todayStr(); else delete cur[k]; ye[y] = cur; S.hh = Object.assign({}, S.hh, {yearEnd: ye}); saveHH(); render(); },
  yeGo(t){ S.year = t.dataset.y; store.set('budget.year', S.year); S.tab = t.dataset.t || 'oversigt'; history.replaceState(null, '', '#' + S.tab); render(); if (t.dataset.h) setTimeout(() => { const e = document.getElementById(t.dataset.h); if (e) e.scrollIntoView({behavior: 'smooth', block: 'start'}); }, 60); },
  childKnown(t){ openChildKnown(t.dataset.c, t.dataset.l, t.dataset.ev, +t.dataset.m); }, nyKnown(){ closeModal(); knownModal(); },
  revOpen(){ reviewModal(); }, revSnooze(){ snoozeModal(); }, revSetSwitch(){ setSwitchModal(); },
  revKeepNow(){ const d = addMonthsStr(todayStr(), 12); S.insrev = Object.assign({}, S.insrev, {nextReview: d, snoozedUntil: null, history: ((S.insrev || {}).history || []).concat({type: 'beholdt', date: todayStr()})}); saveInsrev(); render(); toast('Forsikringerne beholdes – næste gennemgang ' + dkDate(d)); },
  remHide(t){ const h = remHideMap(), now = todayStr(); Object.keys(h).forEach(k => { if (h[k] !== 'always' && h[k] <= now) delete h[k]; });
    h[t.dataset.k] = +t.dataset.d ? addMonthsStr(now, 1) : 'always'; S.hh = Object.assign({}, S.hh, {remHide: h}); saveHH(); render(); toast(+t.dataset.d ? 'Skjult i en måned' : 'Skjult – kan vises igen under Skjulte'); },
  remShow(t){ const h = remHideMap(); delete h[t.dataset.k]; S.hh = Object.assign({}, S.hh, {remHide: h}); saveHH(); render(); toast('Vises igen'); },
  csv(){ $('#csvIn').click(); },
  shot(){ window.__shotKeep = null; $('#shotIn').click(); },
  bview(t){ store.set('budget.view', t.dataset.v); render(); },
  goalEdit(t){ goalModal(t.dataset.l); },
  async openDoc(t){ const d = ((S.docs.lines || {})[t.dataset.l] || [])[+t.dataset.i]; if (!d || !S.assets || !S.assets.resolve) return; try { const url = await S.assets.resolve(d.id); const a = document.createElement('a'); a.href = url; a.download = d.name; document.body.appendChild(a); a.click(); a.remove(); } catch (e){ toast('Kunne ikke hente dokumentet'); } },
  delDoc(t){ const lid = t.dataset.l, i = +t.dataset.i, d = ((S.docs.lines || {})[lid] || [])[i]; if (!d) return;
    const reopen = $('#sheet') && !$('#modal').classList.contains('hidden') ? $('#sheet').innerHTML : null;
    if (!confirmInline(t)) return;
    (async () => { const shared = Object.entries(S.docs.lines || {}).some(([k, arr]) => (arr || []).some((x, j) => x.id === d.id && !(k === lid && j === i))); if (!shared){ try { await S.assets.delete(d.id); } catch (e){} } S.docs.lines[lid].splice(i, 1); saveDocs(); refreshDocs(lid); toast('Dokumentet er slettet'); })(); },
  bulk(t){ bulkModal(t.dataset.c, t.dataset.l); },
  recBulk(t){ const b = B(), m = +t.dataset.m, l = findLine(t.dataset.c, t.dataset.l); if (!l) return;
    // kun den aktuelle måned er valgt – man vælger selv de øvrige måneder, beløbet også skal gælde for
    bulkModal(t.dataset.c, t.dataset.l, {months: [m], op: 'set', value: +l.amounts[m] || 0, from: m, fromRec: true}); },
  newPost(t){ const m = t.dataset.m != null ? +t.dataset.m : null; newPostModal({months: m != null ? [m] : [], cat: t.dataset.c, unbudgeted: m != null}); },
  totMode(t){ S.totMode = t.dataset.k; render(); },
  grMonth(t){ if (t.dataset.k){ S.grM = t.dataset.k; render(); } },
  totToggle(t){ const id = t.dataset.c; totOpen.has(id) ? totOpen.delete(id) : totOpen.add(id); const el = $('#totCard'); if (el){ const sc = el.querySelector('.tscroll')?.scrollLeft || 0; el.outerHTML = totalCard(B(), calc(B())); const n = $('#totCard .tscroll'); if (n) n.scrollLeft = sc; } },
  totAll(){ if (totOpen.size) totOpen.clear(); else B().categories.forEach(c => totOpen.add(c.id)); const el = $('#totCard'); if (el) el.outerHTML = totalCard(B(), calc(B())); },
  restore(){ $('#backupIn').click(); },
  backup(){
    openModal(`<h2>Sikkerhedskopi</h2><p class="muted" style="margin:0 0 12px">Én fil med alt: alle år, afstemninger, forsikringsoplysninger, tilbud og besparelser. Brug den som backup eller til at flytte data til en anden version af appen.</p>
      <div class="inline">${S.dl ? '<button class="btn primary" data-act="bkDown">⬇ Download sikkerhedskopi</button>' : ''}<button class="btn" data-act="bkUp">Gendan fra fil…</button></div>
      <div class="acts"><span class="sp"></span><button class="btn" data-act="close">Luk</button></div>`, () => {
      MODAL_ACTS = {
        async bkDown(){ const d = new Date(), name = `Familiebudget-backup-${d.toISOString().slice(0, 10)}.json`;
          try { await S.dl.save({filename: name, data: JSON.stringify(backupData(), null, 1)}); closeModal(); toast('Sikkerhedskopien er gemt ✓'); } catch (e){ if (e && e.code !== 'declined') toast('Kunne ikke gemme filen'); } },
        bkUp(){ closeModal(); $('#backupIn').click(); }
      };
    });
  },
  clearFlt(){ S.f = {q: '', cat: '', kind: '', m: S.f.m}; render(); },
  fltTog(t){ const f = t.closest('.fbar'), on = !f.classList.contains('open'); f.classList.toggle('open', on); t.setAttribute('aria-expanded', String(on)); store.set('flt.open', on ? '1' : '0'); },
  recDev(){ S.f = {q: '', cat: '', kind: S.f.kind === 'dev' ? '' : 'dev', m: S.f.m}; render(); },
  recShut(t){ const k = t.dataset.m + ':' + t.dataset.c, el = t.closest('.rcat'); recShut.has(k) ? recShut.delete(k) : recShut.add(k); el.classList.toggle('shut', recShut.has(k)); },
  recEnd(){ jumpTo('recSum'); },
  recMonth(t){ S.recMonth = +t.dataset.m; render(); },
  toggleZero(t){ const k = t.dataset.k; hideZero[k] = !hideZero[k]; store.set('budget.hideZero.v2', JSON.stringify(hideZero)); render(); },
  async bankCopy(){ const txt = bankBriefText(bankBrief()); try { await navigator.clipboard.writeText(txt); toast('Oplægget er kopieret ✓'); } catch (e){ toast('Kunne ikke kopiere'); } },
  bankMet(){ S.hh.bankMeet = todayStr(); saveHH(); render(); toast('Noteret – appen minder jer om et nyt møde, når der er grund til det'); },
  recMark(){ const b = B(), m = curRecMonth(b); const go = () => {
    { const bank = b.bank && b.bank[m]; if (bank != null){ const d0 = whole(bank - calc(b).end[m]); if (d0 && Math.abs(d0) <= REC_ROUND){ bookReg(b, m, d0); toast(`Afrunding på ${kr(d0)} er bogført som regulering`); } } } b.rec = b.rec || Array(12).fill(false); b.rec[m] = true; const d = new Date(); b.reconciled = d.getDate() + '. ' + MONL[d.getMonth()] + ' ' + d.getFullYear(); saveYear(); S.recMonth = Math.min(11, m + 1); render(); window.scrollTo(0, 0); setTimeout(() => recBriefModal(b, m), 400); };
    // en måned der ikke er slut endnu, har kun planlagte betalinger – spørg først
    const lbd = lastBankDay(+b.year, m); lbd.setHours(23, 59, 0, 0);
    if (new Date() < lbd) confirmModal(`${MONL[m][0].toUpperCase() + MONL[m].slice(1)} er ikke slut endnu (sidste bankdag er ${bankDayTxt(lastBankDay(+b.year, m))}). Planlagte betalinger kan nå at ændre sig, og saldoen i banken kan ikke tjekkes endnu. Markér alligevel som afstemt?`, 'Markér alligevel', go); else go(); },
  recOpen(){ const b = B(), m = curRecMonth(b); if (b.rec) b.rec[m] = false; saveYear(); render(); },
  recRest(t){ const b = B(), l = findLine(t.dataset.c, t.dataset.l), m = +t.dataset.m; if (!l) return; const v = +l.amounts[m] || 0; let n = 0;
    for (let k = m + 1; k < 12; k++) if (!isRec(b, k) && (+l.amounts[k] || 0) !== 0 && l.amounts[k] !== v){ l.amounts[k] = v; n++; }
    saveYear(); render(); toast(n ? `${fmt(v)} kr brugt i ${n} senere måned${n > 1 ? 'er' : ''}` : 'Ingen senere betalinger at ændre'); },
  recGo(t){ closeModal(); S.tab = 'afstem'; S.recMonth = +t.dataset.m; S.f = Object.assign({}, S.f, {q: '', cat: '', kind: ''}); history.replaceState(null, '', '#afstem'); render(); setTimeout(() => ACTS.recJump(t), 60); },
  recJump(t){ const el = document.querySelector(`[data-rcl="${CSS.escape(t.dataset.l)}"]`); if (!el){ if (t.again) return toast('Posten findes ikke længere i budgettet'); S.f = Object.assign({}, S.f, {q: '', cat: '', kind: ''}); hideZero.afstem = false; render(); setTimeout(() => ACTS.recJump({dataset: {l: t.dataset.l}, again: 1}), 60); return; } { const rc = el.closest('.rcat.shut'); if (rc){ rc.classList.remove('shut'); const h = rc.querySelector('.cathead'); recShut.delete(h.dataset.m + ':' + h.dataset.c); } } el.scrollIntoView({behavior: 'smooth', block: 'center'}); setTimeout(() => { el.focus(); el.select && el.select(); }, 350); },
  recRente(t){ const b = B(), m = curRecMonth(b), rl = renterLine(b); if (!rl) return; keepPlan(rl, m); rl.amounts[m] = whole(+t.dataset.v); saveYear(); render(); toast(`Renter i ${MONL[m]} er rettet til ${kr(rl.amounts[m])}`); },
  recReg(){ const b = B(), m = curRecMonth(b), c = calc(b), bank = b.bank && b.bank[m]; if (bank == null) return; const diff = whole(bank - c.end[m]); if (!diff) return;
    bookReg(b, m, diff); saveYear(); render(); toast('Differencen er bogført som regulering'); }
};
function bookReg(b, m, diff){
    let reg = null; b.categories.forEach(cat => cat.lines.forEach(l => { if (/^regulering$/i.test(l.name)) reg = l; }));
    if (!reg){ const cat = b.categories.find(x => /diverse/i.test(x.name)) || b.categories.filter(x => x.type === 'expense').pop(); reg = {id: uniqueLineId('Regulering'), name: 'Regulering', amounts: Array(12).fill(0), oneOff: true}; cat.lines.push(reg); }
    keepPlan(reg, m); reg.amounts[m] = whole((+reg.amounts[m] || 0) - diff);
}
document.addEventListener('click', e => {
  const tab = e.target.closest('[data-tab]');
  if (tab){ if (tab.closest('#modal')) closeModal(); S.tab = tab.dataset.tab; history.replaceState(null, '', '#' + S.tab); render(); window.scrollTo(0, 0); return; }
  const t = e.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act;
  if (MODAL_ACTS[a]){ e.preventDefault(); MODAL_ACTS[a](t, e); return; }
  if (ACTS[a]){ e.preventDefault(); ACTS[a](t, e); }
});
document.addEventListener('toggle', e => { if (e.target.id === 'genFold') store.set('ins.open', e.target.open ? '1' : '0'); if (e.target.id === 'ideasFold') store.set('ideas.open', e.target.open ? '1' : '0'); if (e.target.id === 'remOptFold') store.set('rem.opt', e.target.open ? '1' : '0'); }, true);

const startJump = routeFromHash();
render();
if (startJump) jumpTo(startJump);
initDb();
})();
