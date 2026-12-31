const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { applyTranslationOverrides } = require('../scripts/translation-overrides.cjs');
const root = path.join(__dirname, '..');
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const dict = read('data/dictionary.json'), patch = read('data/i18n-patch.json');
applyTranslationOverrides(patch, dict);
const source = fs.readFileSync(path.join(root, 'src/maplescouter-en-fix.user.js'), 'utf8');
const ctx = vm.createContext({ data: () => ({ dict, rules: read('data/rules.json') }), HANGUL: /[가-힣]/ });
vm.runInContext(source.slice(source.indexOf('  var KO_NUM_UNITS'), source.indexOf('  function translateTitle(')), ctx);
const reviewed = read('data/overrides/2026-09-17.json');

test('every current boss plan translates after the popup splits it into phase rows', () => {
  const fixture = read('test/fixtures/boss-burst-plans.json');
  assert.equal(fixture.plans.length, 27);
  const fragments = new Set();
  for (const plan of fixture.plans) {
    // The site strips phase headings and splits on / before rendering. An exact
    // translation of the complete raw plan cannot cover these text nodes.
    const rows = plan.raw.split('/').map(s => s.trim().replace(/^\d+페\s*[:：]?\s*/, ''));
    assert.deepEqual(rows, plan.rows.map(r => r.ko), plan.boss);
    for (const row of plan.rows) {
      fragments.add(row.ko);
      assert.equal(ctx.translateString(row.ko), row.en, `${plan.boss} ${plan.type}: ${row.ko}`);
      assert.deepEqual(row.en.match(/\d+/g), row.ko.match(/\d+/g), row.ko);
      assert.doesNotMatch(row.en, /[가-힣]/);
      assert.ok(ctx.translateString(row.en) === null || ctx.translateString(row.en) === row.en);
    }
    const full = ctx.translateString(plan.raw);
    assert.doesNotMatch(full, /[가-힣]/);
    assert.deepEqual(full.match(/\d+/g), plan.raw.match(/\d+/g), plan.boss);
  }
  assert.equal(fragments.size, 35);
});

test('burst-count rows support changing counts, subphases and inline Ascent casts', () => {
  for (const [ko, en] of [
    ['1극 1준', '1 full burst / 1 mini-burst'],
    ['7극 12준(4어센)', '7 full bursts / 12 mini-bursts (4 Ascent casts)'],
    ['2-3: 7극 1준 1어센', '2-3: 7 full bursts / 1 mini-burst (1 Ascent cast)'],
    ['2-3 7극 2준', '2-3: 7 full bursts / 2 mini-bursts'],
    ['  2-3： 7극 2준  ', '  2-3: 7 full bursts / 2 mini-bursts  '],
  ]) assert.equal(ctx.translateString(ko), en);
  for (const name of ['3극친구', '준', '2-3 Character', '3극 4준 알수없는설명']) {
    assert.equal(ctx.builtinRules(name, {dict}), null, name);
  }
});

test('reviewed boss timing notes work in i18next and retain their numbers', () => {
  for (const [ko, en] of Object.entries(read('data/overrides/2026-10-28.json'))) {
    assert.equal(patch[ko], en);
    assert.equal(ctx.translateString(ko), en);
    assert.deepEqual(en.match(/\d+/g), ko.match(/\d+/g), ko);
    assert.doesNotMatch(en, /[가-힣]/);
  }
});

test('boss-plan translation keeps the React span attached across repeated A/B changes', () => {
  const c = vm.createContext({
    HANGUL: /[가-힣]/, inOwnUi: () => false, location: {pathname: '/en/manual/result'},
    clarifiedControlLabel: () => null, isPlayerNameContext: () => false,
    translateUpgradeFragment: () => false, translateBillboardAmount: () => false, translateDpsFragment: () => false, translateEquipmentSummaryFragment: () => false, translateStatisticsFragment: () => false, translateDurationFragment: () => false, translateRankingSeason: () => false,
    rankingSeason: () => null, translateSoulMeasure: () => false,
    translateRewardFragment: () => false, translateString: ctx.translateString, BADGE_TITLES: {},
  });
  vm.runInContext(source.slice(source.indexOf('  function featurePath('), source.indexOf('  function isInputRoute(')), c);
  vm.runInContext(source.slice(source.indexOf('  function normKey('), source.indexOf('  var ATTRS')), c);
  vm.runInContext(source.slice(source.indexOf('  function translateTextNode('), source.indexOf('  // The farming slider')), c);
  const node = {nodeValue: ''};
  const span = {tagName: 'SPAN', children: [], closest: () => null,
    get textContent() { return node.nodeValue; }, set textContent(v) { node.nodeValue = v; }};
  node.parentElement = span;
  const parent = {children: [span], get textContent() { return span.textContent; },
    set textContent(v) { assert.fail('Detached the live React span: ' + v); }};
  for (const raw of ['4극 3준(입장극)', '3극 4준(선준극,1어센)', '4극 3준(입장극)', '3극 4준(선준극,1어센)']) {
    node.nodeValue = raw;
    c.tryElementTranslate(parent, {dict});
    c.tryElementTranslate(span, {dict});
    c.translateTextNode(node);
    assert.equal(node.nodeValue, ctx.translateString(raw));
    assert.equal(parent.children[0], span);
  }
});

test('new manual workspace guidance and supporter labels translate completely', () => {
  for (const [ko,en] of Object.entries(read('data/overrides/2026-10-26.json'))) {
    assert.equal(patch[ko],en,ko);
    assert.equal(ctx.translateString(ko),en,ko);
    assert.doesNotMatch(en,/[가-힣]/);
    assert.deepEqual(en.match(/\d+/g),ko.match(/\d+/g),ko);
    assert.ok(ctx.translateString(en) === null || ctx.translateString(en) === en,en);
  }
});

test('October account, liberation and border translations retain values and literal confirmations', () => {
  for (const [ko, en] of Object.entries(read('data/overrides/2026-10-22.json'))) {
    assert.equal(patch[ko], en, ko);
    assert.equal(ctx.translateString(ko), en, ko);
    if (!ko.includes('내일 00시부터')) assert.deepEqual(en.match(/\d+/g), ko.match(/\d+/g), ko);
    assert.ok(ctx.translateString(en) === null || ctx.translateString(en) === en, en);
  }
  assert.equal(ctx.translateString('테두리 변경은 하루 2번 가능합니다 (오늘 1번 남음)'), 'Border changes: 2 per day (1 remaining today)');
  assert.equal(ctx.translateString('테두리 변경은 하루 2번 가능합니다 (오늘 0번 남음)'), 'Border changes: 2 per day (0 remaining today)');
  assert.equal(ctx.translateString(' · 2026-10-22 가입'), ' · Joined 2026-10-22');
  assert.equal(ctx.translateString('탈퇴'), 'Delete Account');
  assert.equal(ctx.translateString('Type "탈퇴" to confirm'), null);
  assert.equal(ctx.translateString('Type "탈퇴" to confirm account deletion.'), null);
  assert.equal(ctx.translateString('오늘 변경 완료 · 내일 00시부터'), 'Changed today · Available again tomorrow at 00:00');
});

test('reset refunds translate complete dynamic text without changing resource counts', () => {
  const out = 'Before the first X: Energy 1,116 / 1,190 · Fragments 32,285 / 34,054';
  assert.equal(ctx.translateString('X 없는 데까지 — 기운 1,116 / 1,190 · 조각 32,285 / 34,054'), out);
  assert.equal(ctx.translateString('X 없는 데까지 — Energy 1,116 / 1,190 · Fragment 32,285 / 34,054'), out);
  assert.equal(ctx.translateString('X 없는 데까지 — 기운 8 / 15 · 조각 20 / 300'), 'Before the first X: Energy 8 / 15 · Fragments 20 / 300');
});
test('derived Cadena card titles and current site labels are translated', () => {
  const current = {...read('data/overrides/2026-10-15.json'), '매서커':'Chain Arts: Grand Arsenal', '토렌트':'Chain Arts: Cyclone'};
  for (const [ko,en] of Object.entries(current)) assert.equal(ctx.translateString(ko),en,ko);
  assert.equal(ctx.translateString('마이페이지는 HARD인데 인게임 스케줄러엔 NORMAL로 등록돼 있어요 — 확인하세요'), 'Difficulty mismatch: My Page HARD; in-game schedule NORMAL.');
});

test('dynamic EXP, duration, Dojo and draw labels preserve their numbers', () => {
  for (const [ko,en] of [
    ['326.7개','326.7 items'], ['2시간 51분','2h 51m'], ['283Hours 47분','283h 47m'],
    ['1,100Hours 36분','1,100h 36m'], ['1,100시간 36분','1,100h 36m'], ['30분','30 min'], ['2.5분','2.5 min'],
    ['(현재 레벨의 41.10%)','(41.10% of the current level)'], ['50층 (핑크빈)','Floor 50 (Pink Bean)'],
    ['0.53T(반감)','0.53T (elemental resistance)'], ['5표','5 entries'], ['데이터 기준 : 2025-02-21','Data as of: 2025-02-21']
  ]) {assert.equal(ctx.translateString(ko),en);assert.deepEqual(en.match(/[\d,.]+/g),ko.match(/[\d,.]+/g));}
});
test('reward particles are scoped to the reward card and preserve React nodes', () => {
  const c=vm.createContext({location:{pathname:'/en/info'}});
  vm.runInContext(source.slice(source.indexOf('  function translateRewardFragment('),source.indexOf('  // React emits a number')),c);
  const amount={nodeValue:'1,234,567'},parent={tagName:'DIV',textContent:'Possible additional rewards: 1,234,567에',parentElement:null};
  const particle={nodeValue:'에',parentElement:parent};
  assert.equal(c.translateRewardFragment(particle),true);assert.equal(particle.nodeValue,' + ');assert.equal(amount.nodeValue,'1,234,567');
  particle.nodeValue='을 추가로 얻을 수도 있습니다.';assert.equal(c.translateRewardFragment(particle),true);assert.equal(particle.nodeValue,'');
  particle.nodeValue='에';parent.textContent='An unrelated Korean name';assert.equal(c.translateRewardFragment(particle),false);assert.equal(particle.nodeValue,'에');
  parent.textContent='Possible additional rewards:';c.location.pathname='/en/input';assert.equal(c.translateRewardFragment(particle),false);
});
test('farming minutes preserve the live numeric node and leave unrelated text alone', () => {
  const c=vm.createContext({location:{pathname:'/en/exp/monster'}});
  vm.runInContext(source.slice(source.indexOf('  function translateDurationFragment('),source.indexOf('  // The reward card')),c);
  const number={nodeType:3,nodeValue:'30'},unit={nodeValue:'분',previousSibling:number};
  assert.equal(c.translateDurationFragment(unit),true);assert.equal(unit.nodeValue,' min');assert.equal(number.nodeValue,'30');
  number.nodeValue='45';assert.equal(c.translateDurationFragment(unit),false);assert.equal(number.nodeValue,'45');
  unit.nodeValue='분';c.location.pathname='/en/info';assert.equal(c.translateDurationFragment(unit),false);
  c.location.pathname='/en/exp/monster';number.nodeValue='player';assert.equal(c.translateDurationFragment(unit),false);
});
test('ASCII character names are protected even when they match a translated placeholder', () => {
  const c=vm.createContext({location:{pathname:'/en/input'},inOwnUi:()=>false,clarifiedControlLabel:()=>null,isPlayerNameContext:()=>true});
  vm.runInContext(source.slice(source.indexOf('  function translateTextNode('),source.indexOf('  // The reward card')),c);
  const node={nodeValue:'XXX',parentElement:{closest:()=>null}};
  c.translateTextNode(node);assert.equal(node.nodeValue,'XXX');
});

test('reviewed UI strings work in both i18next and exact DOM text, including whitespace', () => {
  // Evan’s GMS release supersedes the September working name.
  const current = {...reviewed, '드래곤 소어/버티컬 피니셔':'Dragon Soar / Vertical Plummet'};
  for (const [ko, en] of Object.entries(current)) {
    assert.equal(patch[ko], en, ko);
    assert.equal(ctx.translateString(ko), en, ko);
    assert.deepEqual(en.match(/{{[^}]+}}/g), ko.match(/{{[^}]+}}/g), ko);
  }
});

test('all 184 probability tables preserve every number, row and odds column', () => {
  const tables = Object.entries(reviewed).filter(([ko]) => ko.startsWith('\n') && /\s{2,}[\d.]+%/.test(ko));
  assert.equal(tables.length, 184);
  for (const [ko, en] of tables) {
    assert.doesNotMatch(en, /[가-힣]/);
    assert.deepEqual(en.match(/\d+(?:\.\d+)?/g), ko.match(/\d+(?:\.\d+)?/g));
    assert.equal(en.split('\n').length, ko.split('\n').length);
    assert.deepEqual(en.match(/\s{2,}\d+(?:\.\d+)?%\s*$/gm), ko.match(/\s{2,}\d+(?:\.\d+)?%\s*$/gm));
  }
});

test('potential skill names use GMS terminology', () => {
  const table = Object.values(reviewed).find(s => s.includes('Decent Speed Infusion'));
  assert.ok(table);
  assert.doesNotMatch(table, /Wind Booster/);
});

test('HEXA icon labels translate complete skill groups before splitting Korean runs', () => {
  assert.equal(ctx.translateString('hexa-이슈타르의 링 VI'), 'HEXA: Ishtar’s Ring VI');
  assert.equal(ctx.translateString('hexa-유니콘 스파이크 VI/거스트 다이브 VI/스트라이크 듀얼샷 VI'), 'HEXA: Unicorn Spike VI/Gust Dive VI/Stunning Strikes VI');
});

test('class analysis metadata translates around the server date and sample count', () => {
  const out = ctx.translateString('기준일 2026-09-13 · 샘플 8,795캐릭터 (환산주스탯 구간별)');
  assert.doesNotMatch(out, /[가-힣]/);
  assert.match(out, /2026-09-13/);
  assert.match(out, /8,795 characters by Equivalent Stat range/);
});

test('reviewed English is not changed a second time by legacy English substitutions', () => {
  for (const en of Object.values(reviewed)) {
    if (/[가-힣]/.test(en)) continue; // Required literal submission tag stays Korean.
    const again = ctx.translateString(en);
    assert.ok(again === null || again === en, `${en} -> ${again}`);
  }
});

for (const [ko, en] of [
  ['2086억 6801만 6589', '208,668,016,589'],
  ['1.5억', '150,000,000'], ['8천만', '80,000,000'],
  ['1.5천만', '15,000,000'], ['2경 3조', '20,003,000,000,000,000'],
  ['0억', '0'],
]) test(`Korean numeric display: ${ko}`, () => assert.equal(ctx.koreanNumberToEnglish(ko), en));

test('numeric translation leaves malformed strings and non-numeric names alone', () => {
  for (const text of ['억', '천만', '1..5억', '1억garbage', '23천억', '억1만', '1억2만3조oops', 'HTomer']) {
    assert.equal(ctx.koreanNumberToEnglish(text), null, text);
  }
});

test('dynamic equipment levels and stat tooltips retain their meaning', () => {
  assert.equal(ctx.translateString('250제 모자'), 'Lv. 250 Hat');
  assert.equal(ctx.translateString('운 32 증가'), 'LUK +32');
  assert.equal(ctx.translateString('힘 100 증가'), 'STR +100');
});

function localeHarness(current, saved, referrer = '') {
  let redirected, value = saved;
  const ctx = vm.createContext({
    URL, URLSearchParams, readSiteRegion: () => null, LOCALES: ['ko', 'en', 'ja', 'ch'], LS_LOCALE: 'locale',
    location: { pathname: current, origin: 'https://maplescouter.com', search: '?manual=true', hash: '#boss', replace: url => { redirected = url; } },
    document: { referrer },
    localStorage: { getItem: () => value, setItem: (_key, v) => { value = v; } },
  });
  vm.runInContext(source.slice(source.indexOf('  function pathLocale('), source.indexOf('  /* ---------------- 2. Region')), ctx);
  return { ctx, value: () => value, redirected: () => redirected };
}

test('detailed results retain English when a native route defaults to Korean', () => {
  const h = localeHarness('/ko/result', 'en', 'https://maplescouter.com/en/input');
  assert.equal(h.ctx.restoreLocale(), true);
  assert.equal(h.redirected(), '/en/gms/manual/result?manual=true#boss');
  assert.equal(h.value(), 'en');
  assert.equal(h.ctx.navigationLocale('/en/input', '/ko/result', 'en'), 'en');
});

test('deliberate language changes on the same page still work in both directions', () => {
  for (const [from, to] of [['en','ko'], ['ko','en'], ['ja','en']]) {
    const h = localeHarness(`/${to}/gms/manual/input`, from, `https://maplescouter.com/${from}/input`);
    const item = { textContent: {en:'English',ko:'Korean',ja:'Japanese'}[to], closest: () => ({}) };
    h.ctx.rememberLanguageChoice({ target: { closest: () => item } });
    assert.equal(h.ctx.restoreLocale(), false);
    assert.equal(h.value(), to);
    assert.equal(h.ctx.navigationLocale(`/${from}/input`, `/${to}/input`, h.value()), to);
  }
});

test('fresh entry and lookalike origins cannot overwrite the remembered language', () => {
  for (const ref of ['', 'https://maplescouter.com/en/result', 'https://maplescouter.com.evil.example/en/result']) {
    const h = localeHarness('/ko/result', 'en', ref);
    assert.equal(h.ctx.restoreLocale(), true);
    assert.equal(h.value(), 'en');
  }
});

test('first visit records the visible locale and ordinary navigation keeps it', () => {
  const h = localeHarness('/en/gms/manual/input', null);
  assert.equal(h.ctx.restoreLocale(), false);
  assert.equal(h.value(), 'en');
  assert.equal(h.ctx.navigationLocale('/en/input', '/en/base', 'en'), 'en');
});

const september24 = read('data/overrides/2026-09-24.json');
test('September 24 translations preserve placeholders and do not rewrite their own English', () => {
  for (const [ko, en] of Object.entries(september24)) {
    assert.equal(patch[ko], en, ko);
    assert.equal(ctx.translateString(ko), en, ko);
    assert.doesNotMatch(en, /[가-힣—]/);
    assert.deepEqual(en.match(/\{\{?\w+\}?\}/g), ko.match(/\{\{?\w+\}?\}/g), ko);
    assert.ok(ctx.translateString(en) === null || ctx.translateString(en) === en, en);
  }
});

test('Inner Ability generated rolls retain the stat, value and unit', () => {
  for (const [ko, en] of [
    ['공격 속도 1단계 증가', 'Attack Speed +1'],
    ['버프 스킬의 지속 시간 38% 증가', 'Buff Duration +38%'],
    ['10레벨마다 공격력 1 증가', 'ATT +1 per 10 levels'],
    ['16레벨마다 마력 1 증가', 'Magic ATT +1 per 16 levels'],
    ['AP를 직접 투자한 DEX의 5% 만큼 STR 증가', 'STR increase: 5% of DEX from assigned AP'],
    ['STR 20, DEX 10 증가', 'STR +20, DEX +10'],
    ['패시브 스킬 레벨 1 증가', 'Passive Skill Level +1'],
    ['패시브 스킬의 스킬레벨 1 증가', 'Passive Skill Level +1'],
    ['모든 능력치 40 증가', 'All Stats +40'],
    ['다수 공격 스킬의 공격 대상 1 증가', 'Targets Hit for Multi-target Skills +1'],
    ['메소 획득량 20% 증가', 'Mesos Obtained +20%'],
    ['아이템 드롭률 15% 증가', 'Item Drop Rate +15%'],
    ['스킬 사용 시 20% 확률로 재사용 대기시간이 미적용', 'Chance to Skip Cooldown: 20%'],
    ['방어력의 25% 만큼 데미지 고정값 증가', 'Flat Damage increase: 25% of Defense'],
  ]) assert.equal(ctx.translateString(ko), en, ko);
});

test('Inner Ability costs convert complete quantities in either site layout', () => {
  for (const [ko, en] of [
    ['2만 명성치 · 200만 메소', '20,000 Honor EXP · 2,000,000 mesos'],
    ['1회 비용 명성치 2만 · 메소 200만', 'Cost per reroll: 20,000 Honor EXP · 2,000,000 mesos'],
    ['명성치 1억 2000만', '120,000,000 Honor EXP'],
    ['0 명성치', '0 Honor EXP'],
    ['메소 1.5억', '150,000,000 mesos'],
    ['1회 비용 심연의 서큘레이터 1개', 'Cost per reroll: Abyss Circulator ×1'],
  ]) assert.equal(ctx.translateString(ko), en, ko);
  for (const value of ['1..5억 메소','23천억 명성치','HTomer','메소친구','some 200만 메소 text']) {
    assert.equal(ctx.abilityText(value, { dict }), null, value);
  }
});

test('Circulator constraints translate whole messages without losing rank or line restrictions', () => {
  assert.equal(ctx.translateString('카오스 서큘레이터는 어빌리티 등급이 유니크 이상이어야 씁니다'), 'Chaos Circulator requires Unique Inner Ability or higher.');
  assert.equal(ctx.translateString('심연의 서큘레이터는 어빌리티 등급이 레전드리 이상이어야 씁니다'), 'Abyss Circulator requires Legendary Inner Ability or higher.');
  assert.equal(ctx.translateString('블랙 서큘레이터는 2·3번째 옵션이 레전드리면 쓸 수 없습니다'), 'Black Circulator cannot be used if line 2 or 3 is Legendary.');
  assert.equal(ctx.translateString('레전드리 서큘레이터는 이미 레전드리인 어빌리티에는 쓸 수 없습니다'), 'Legendary Circulator cannot be used on Legendary Inner Ability.');
});

test('assembled ability explanations preserve live probabilities and locked option names', () => {
  const prefix = '레전드리 전용. 명성치와 메소를 함께 쓰고 등급 상승은 없지만, 2·3번째 옵션도 레전드리가 나올 수 있습니다 (';
  for (const odds of ['2','2.5']) assert.equal(ctx.translateString(prefix + odds + '%).'), september24[prefix] + odds + '%).');
  const honor = '명성치로 등급과 옵션을 함께 재설정합니다. 옵션을 고정하지 않았을 때만 등급이 오릅니다';
  const out = ctx.translateString(honor + ' (유니크 → 레전드리 1%).');
  assert.doesNotMatch(out, /[가-힣]/);
  assert.match(out, /Unique → Legendary 1%/);
  const locked = ctx.translateString('고정해 둔 옵션(보스 몬스터 공격 시 데미지 % 증가)은 다른 줄에 다시 나오지 않아 목록에서 빠집니다.');
  assert.match(locked, /Locked lines \(Boss Damage %\)/);
  assert.doesNotMatch(locked, /[가-힣]/);
});

test('new ranking timestamps stay timestamps rather than combat-duration labels', () => {
  assert.equal(ctx.translateString('9/20(일) 16시 20분 05초'), 'Sep 20 (Sun) 16:20:05');
  assert.equal(ctx.translateString('(본캐 비율 15.25%)'), '(Main character share: 15.25%)');
  assert.equal(ctx.translateString('레전드리 공격 속도 단계 증가 : 1 ~ 1'), 'Legendary Attack Speed: 1 to 1');
});

const october1 = read('data/overrides/2026-10-01.json');
test('October translations preserve placeholders and stable plain English', () => {
  for (const [ko, en] of Object.entries(october1)) {
    assert.equal(patch[ko], en, ko);
    assert.equal(ctx.translateString(ko), en, ko);
    assert.doesNotMatch(en, /[가-힣—]/);
    assert.deepEqual(en.match(/\{\{?\w+\}?\}/g), ko.match(/\{\{?\w+\}?\}/g), ko);
    assert.ok(ctx.translateString(en) === null || ctx.translateString(en) === en, en);
  }
});
test('Soul simulator messages keep live stages, probabilities and equipment names', () => {
  for (const [ko, en] of [
    ['소울 증폭 (4단계 도전)', 'Amplify Soul (Stage 4)'],
    ['소울 증폭 3단계 · 레전드리', 'Soul Amplification stage 3 · Legendary'],
    ['천장까지 24회', '24 attempts until guaranteed'],
    ['4단계 소울 에테르', 'Stage 4 Soul Ether'],
    ['등급 상승 보장 진행도 · 상승 확률 0.015%', 'Rank-up progress. Chance: 0.015%'],
    ['Example Weapon — 증폭 2단계 · 유니크 잠재를 불러왔습니다', 'Example Weapon: Amplification stage 2, Unique Potential loaded.'],
    ['Example Weapon — 소울 증폭 전 상태로 시작합니다', 'Example Weapon: starting without Soul Amplification.'],
    ['Example Weapon — 소울 잠재 옵션을 확률표에서 찾지 못해 에픽 등급으로 새로 굴렸습니다', 'Example Weapon: Soul Potential did not match the probability table. Rerolled at Epic rank.'],
    ['지금 유니크 줄이라 레전드리 목표를 채울 수 없습니다', 'This line is Unique, so it cannot reach a Legendary target.'],
    ['이 줄은 최대 38까지만 나옵니다', 'This line can roll 38 at most.'],
  ]) assert.equal(ctx.translateString(ko), en, ko);
});
test('Soul measure labels retain React text nodes and update again after a rerender', () => {
  const h = vm.createContext({ location: { pathname: '/en/simulator/soul' } });
  vm.runInContext(source.slice(source.indexOf('  var soulMeasures'), source.indexOf('  // Second-chance matching')), h);
  const value = { nodeType: 3, nodeValue: '1' }, suffix = { nodeType: 3, nodeValue: '단계' };
  const parent = { closest: () => true, childNodes: [value, suffix] };
  value.parentElement = suffix.parentElement = parent;
  assert.equal(h.translateSoulMeasure(value), true);
  assert.equal(value.nodeValue + suffix.nodeValue, 'Stage 1');
  value.nodeValue = '4'; // React changes only its dynamic value, not the static suffix.
  assert.equal(h.translateSoulMeasure(value), true);
  assert.equal(value.nodeValue + suffix.nodeValue, 'Stage 4');
  assert.equal(parent.childNodes[0], value);
  assert.equal(parent.childNodes[1], suffix);
  for (const [input, output] of [['25회','25 attempts'],['1회','1 attempt'],['9.2개','9.2 items']]) {
    const n = { nodeType:3, nodeValue:input, parentElement:parent };
    assert.equal(h.translateSoulMeasure(n), true);
    assert.equal(n.nodeValue, output);
  }
  h.location.pathname = '/ko/simulator/soul';
  value.nodeValue = '2';
  assert.equal(h.translateSoulMeasure(value), false);
  assert.equal(value.nodeValue, '2');
});

test('October 8 translations preserve CDR thresholds, skill levels and amplification stages', () => {
  for (const [ko, en] of Object.entries(read('data/overrides/2026-10-08.json'))) {
    assert.equal(patch[ko], en);
    assert.equal(ctx.translateString(ko), en);
    assert.doesNotMatch(en.replace('N기', ''), /[가-힣—]/); // Native post-i18next replacement token.
    assert.ok(ctx.translateString(en) === null || ctx.translateString(en) === en);
  }
  for (const n of [1, 2, 3, 4]) {
    assert.equal(ctx.translateString(`무기 소울 잠재 증폭 ${n}단계`), `Weapon Soul Potential amplification: Stage ${n}`);
  }
});

test('ranking season descriptions survive the native post-translation placeholder replacement', () => {
  const key = '메이플 공식 연무장 컨텐츠 N기 데이터를 기반으로 합니다.';
  for (const n of [2, 4, 5, 10]) {
    const rendered = patch[key].replace(' N기', ` ${n}기`);
    assert.equal(ctx.rankingSeason(`${n}기`, '/en/battle-ranking'), `Season ${n}`);
    assert.equal(ctx.translateString(rendered), `Based on Season ${n} data from MapleStory's official Training Grounds.`);
  }
  assert.doesNotMatch(patch[key].replace(' N기', ''), /[가-힣]|Season N/);
  assert.equal(ctx.rankingSeason('2기', '/en/coordination'), null);
  assert.equal(ctx.rankingSeason('2기', '/ko/battle-ranking'), null);
});

test('ranking tabs translate split season nodes without replacing them', () => {
  const h = vm.createContext({ location: { pathname: '/en/battle-ranking' } });
  vm.runInContext(source.slice(source.indexOf('  var rankingMeasures'), source.indexOf('  var soulMeasures')), h);
  const value = { nodeType: 3, nodeValue: '5' }, suffix = { nodeType: 3, nodeValue: '기' };
  const parent = { getAttribute: () => 'tab', childNodes: [value, suffix] };
  value.parentElement = suffix.parentElement = parent;
  h.translateRankingSeason(value);
  assert.equal(value.nodeValue + suffix.nodeValue, 'Season 5');
  value.nodeValue = '4';
  h.translateRankingSeason(value);
  assert.equal(value.nodeValue + suffix.nodeValue, 'Season 4');
  assert.equal(parent.childNodes[0], value);
  assert.equal(parent.childNodes[1], suffix);
  h.location.pathname = '/ko/battle-ranking'; value.nodeValue = '2';
  assert.equal(h.translateRankingSeason(value), false);
  assert.equal(value.nodeValue, '2');
});

test('Soul reroll and stage phrases retain all React-owned nodes during numeric updates', () => {
  const h = vm.createContext({ location: { pathname: '/en/simulator/soul' }, inOwnUi: () => false, isPlayerNameContext: () => false });
  vm.runInContext(source.slice(source.indexOf('  var soulMeasures'), source.indexOf('  var ATTRS')), h);
  for (const [prefix, suffix, expected] of [['소울 증폭 ', '단계', 'Soul Amplification stage '], ['재설정 ', '회', 'Reroll ×']]) {
    const parts = [prefix, '1', suffix].map(nodeValue => ({nodeType: 3, nodeValue}));
    const parent = { closest: () => true, childNodes: parts };
    parts.forEach(n => { n.parentElement = parent; });
    h.translateSoulMeasure(parts[0]);
    parts[1].nodeValue = '4';
    h.translateSoulMeasure(parts[1]);
    assert.equal(parts.map(n => n.nodeValue).join(''), expected + '4');
    assert.deepEqual(parent.childNodes, parts);
  }
  const card = { get children() { throw new Error('Must not replace React children on Soul success'); } };
  assert.doesNotThrow(() => h.tryElementTranslate(card, {}));
});

test('November interface translations retain numbers and stay stable on a second pass', () => {
  for (const [ko, en] of Object.entries(read('data/overrides/2026-11-12.json'))) {
    assert.equal(patch[ko], en, ko);
    assert.equal(ctx.translateString(ko), en, ko);
    assert.doesNotMatch(en, /[가-힣]/, ko);
    assert.deepEqual((en.match(/\d+/g) || []).sort(), (ko.match(/\d+/g) || []).sort(), ko);
    assert.ok(ctx.translateString(en) === null || ctx.translateString(en) === en, en);
  }
});

test('new statistics and Arena text translates after values are composed', () => {
  const prefix = Object.keys(read('data/overrides/2026-11-12.json')).find(k => k.startsWith('같은 헥환대'));
  for (const count of [0, 4, 48]) {
    assert.equal(ctx.translateString(prefix + count + '/48)'), patch[prefix] + count + '/48)');
  }
  for (const [ko, en] of [
    ['시즌 1 랭킹', 'Season 1 Ranking'], ['시즌 2 Hall of Honor', 'Season 2 Hall of Honor'],
    ['오전 10:22:13 Based on', 'As of 10:22:13 AM'], ['오후 12:30:01 기준', 'As of 12:30:01 PM'],
    ['내용은 200자까지 쓸 수 있습니다.', 'Maximum message length: 200 characters.'],
    ['다음 티어까지 1,234점', 'Points to next tier: 1,234'],
    ['162승 1패', '162 W 1 L'], ['10승 2무 3패', '10 W 2 D 3 L']
  ]) assert.equal(ctx.translateString(ko), en, ko);
  assert.equal(ctx.builtinRules('시즌 1 캐릭터이름', {dict}), null);
});

test('statistics fragments stay scoped and keep their React text nodes', () => {
  const c = vm.createContext({location: {pathname: '/en/culvert'}});
  vm.runInContext(source.slice(source.indexOf('  function translateStatisticsFragment('), source.indexOf('  // The farming slider')), c);
  const parent = {closest: s => s === 'main' ? {} : null};
  const count = {nodeValue: '134'}, unit = {nodeValue: '명', parentElement: parent};
  assert.equal(c.translateStatisticsFragment(unit), true);
  assert.equal(unit.nodeValue, ' chars');
  assert.equal(count.nodeValue, '134');
  const ren = {nodeValue: '렌', parentElement: parent};
  assert.equal(c.translateStatisticsFragment(ren), true);
  assert.equal(ren.nodeValue, 'Ren');
  c.location.pathname = '/en/game/union-duel';
  const heading = {nodeValue: '시즌 3', parentElement: parent};
  assert.equal(c.translateStatisticsFragment(heading), true);
  assert.equal(heading.nodeValue, 'Season 3');
  const diamond = {nodeValue: 'MVP Diamond', parentElement: parent};
  assert.equal(c.translateStatisticsFragment(diamond), true);
  assert.equal(diamond.nodeValue, 'Diamond');
  c.location.pathname = '/en/info';
  diamond.nodeValue = 'MVP Diamond'; unit.nodeValue = '명';
  assert.equal(c.translateStatisticsFragment(diamond), false);
  assert.equal(c.translateStatisticsFragment(unit), false);
});


test('November 19 interface translations and parsed cube labels preserve values', () => {
  for (const [ko,en] of Object.entries(read('data/overrides/2026-11-19.json'))) {
    assert.equal(patch[ko],en); assert.equal(ctx.translateString(ko),en);
    assert.doesNotMatch(en,/[가-힣]/);
    assert.ok(ctx.translateString(en) === null || ctx.translateString(en) === en);
  }
  const labels=read('test/fixtures/cube-probability-labels-2026-11-19.json');
  assert.equal(labels.length,73);
  for(const {label,chance} of labels){
    const en=ctx.translateString(label)||label;
    assert.doesNotMatch(en,/[가-힣]/,label);
    assert.deepEqual(en.match(/[\d.]+/g),label.match(/[\d.]+/g),label);
    assert.match(chance,/^[\d.]+%$/);
  }
});

test('DPS curves retain cooldown thresholds and record counts', () => {
  for(const [ko,en] of [
    ['쿨감 7초 미만','Cooldown reduction below 7s'],
    ['쿨감 7초↑ 전용 (7초 기록 1,234건)','Cooldown reduction 7s+ (7s records: 1,234)'],
    ['쿨감 7초↑ 전용 (통합 배율)','Cooldown reduction 7s+ (combined multiplier)'],
  ]) { assert.equal(ctx.translateString(ko),en); assert.deepEqual(en.match(/[\d,]+/g),ko.match(/[\d,]+/g)); }
  assert.equal(ctx.builtinRules('쿨감친구',{dict}),null);
});

test('DPS season rows and equipment abbreviations preserve React nodes and scope', () => {
  const c=vm.createContext({location:{pathname:'/en/gms/manual/result'}});
  vm.runInContext(source.slice(source.indexOf('  function featurePath('),source.indexOf('  function isInputRoute(')),c);
  vm.runInContext(source.slice(source.indexOf('  var dpsSeasons'),source.indexOf('  // New statistics pages')),c);
  let writes=0;
  const parts=['5','기 · 신뢰 기록 ','1,234','건'].map(value=>({nodeType:3,get nodeValue(){return value},set nodeValue(v){writes++;value=v}}));
  const parent={tagName:'DD',closest:()=>true,childNodes:parts};parts.forEach(n=>n.parentElement=parent);
  for(const [season,count] of [['5','1,234'],['6','2,345']]){
    parts[0].nodeValue=season;parts[2].nodeValue=count;
    assert.equal(c.translateDpsFragment(parts[2]),true);
    assert.equal(parts.map(n=>n.nodeValue).join(''),'Season '+season+' · Verified records: '+count);
    assert.equal(parent.childNodes,parts);
    const settledWrites=writes;c.translateDpsFragment(parts[0]);
    assert.equal(writes,settledWrites,'settled text must not cause another observer mutation');
  }
  c.location.pathname='/en/input'; assert.equal(c.translateDpsFragment(parts[0]),false);
  const badge={nodeValue:'드',parentElement:{textContent:'[드 200%]'}};
  assert.equal(c.translateEquipmentSummaryFragment(badge),false);
  c.location.pathname='/en/info';assert.equal(c.translateEquipmentSummaryFragment(badge),true);assert.equal(badge.nodeValue,'Drop');
  badge.nodeValue='메';badge.parentElement.textContent='메';assert.equal(c.translateEquipmentSummaryFragment(badge),false);
});


test('locked Prime Cube message translates changing prices without changing their value', () => {
  for (const [price,mesos] of [['7억 5000만','750,000,000'],['1억','100,000,000'],['12억 3456만 7890','1,234,567,890'],['1,000','1,000']]) {
    assert.equal(ctx.translateString('프라임 큐브 사용 중 — 첫 번째 옵션이 고정되며 1회 '+price+' 메소가 적용됩니다'),
      'Prime Cube: first line locked. Cost per use: '+mesos+' mesos.');
  }
});

test('December interface copy preserves values and interpolation tokens', () => {
  for (const [ko, en] of Object.entries(read('data/overrides/2026-12-05.json'))) {
    assert.equal(patch[ko], en, ko);
    assert.equal(ctx.translateString(ko), en, ko);
    assert.deepEqual(en.match(/\d+(?:,\d{3})*(?:\.\d+)?/g), ko.match(/\d+(?:,\d{3})*(?:\.\d+)?/g), ko);
    assert.deepEqual((en.match(/{{[^}]+}}/g)||[]).sort(), (ko.match(/{{[^}]+}}/g)||[]).sort(), ko);
    assert.ok(ctx.translateString(en) === null || ctx.translateString(en) === en, en);
  }
});

test('changing efficiency values and billboard charges keep their numeric meaning', () => {
  for (const [ko,en] of [
    ['9레벨당 STR +2','STR +2 per 9 levels'],
    ['렙9당 DEX +1','DEX +1 per 9 levels'],
    ['심환불 1개 19,999,999메소 이하이면 메소 재설정보다 이득','1 Abyss Flame at 19,999,999 mesos or less costs less than meso rerolls.'],
    ['목표 달성 시 평균 · 2추 대비 보총뎀','Average at target · Boss Damage + Damage vs. Flame 2'],
    ['목표 달성 시 평균 · 템피','Average at target · Equipment HP'],
    ['게재 일수는 1~30일로 입력해 주세요.','Display duration must be 1–30 days.'],
    ['전광판 신청 · 이번 달 무료 15일 남음','Billboard request · 15 free days remaining this month'],
    ['전광판 신청 · 이번 달 무료 0일 남음','Billboard request · 0 free days remaining this month'],
    ['영리 · 무료 미적용 · 5일 × 30,000','Commercial · No free days · 5 days × 30,000 KRW'],
    ['무료 3일 + 유료 4일 × 5,000','Free: 3 days + Paid: 4 days × 5,000 KRW'],
    ['무료 2일','Free: 2 days'],
    [' · 유료 4일 20,000원 · 입금 확인 전',' · Paid: 4 days, 20,000 KRW · Payment not confirmed'],
    [' · 유료 4일 20,000원 · 입금 확인됨',' · Paid: 4 days, 20,000 KRW · Payment confirmed'],
    ['현재 인게임 크리티컬 확률이 99.5%입니다.','Current in-game Critical Rate: 99.5%.'],
    ['현재 인게임(Boss) 크리티컬 확률이 101%입니다.','Current in-game Critical Rate (Boss): 101%.'],
  ]) {
    assert.equal(ctx.translateString(ko), en, ko);
    assert.deepEqual((en.match(/[\d,.]+/g)||[]).filter(s=>/\d/.test(s)).sort(), (ko.match(/[\d,.]+/g)||[]).filter(s=>/\d/.test(s)).sort(), ko);
    assert.ok(ctx.translateString(en) === null || ctx.translateString(en) === en, en);
  }
  for (const text of ['원','9레벨당 친구','무료 3일 친구','영리 사용자']) assert.equal(ctx.builtinRules(text,{dict}),null,text);
});

test('billboard amount units stay scoped and preserve live number nodes', () => {
  const c=vm.createContext({location:{pathname:'/en/info'}});
  vm.runInContext(source.slice(source.indexOf('  function translateBillboardAmount('),source.indexOf('  // The DPS reference row')),c);
  const dialog={textContent:'Billboard request'},parent={closest:()=>dialog};
  const value={nodeType:3,nodeValue:'30,000'};
  const unit={nodeType:3,nodeValue:'원',previousSibling:value,parentElement:parent};
  assert.equal(c.translateBillboardAmount(unit),true);
  assert.equal(unit.nodeValue,' KRW');assert.equal(value.nodeValue,'30,000');
  value.nodeValue='60,000';assert.equal(c.translateBillboardAmount(unit),false);assert.equal(value.nodeValue,'60,000');
  unit.nodeValue='일';value.nodeValue='2';assert.equal(c.translateBillboardAmount(unit),true);assert.equal(unit.nodeValue,' days');
  const amount={nodeValue:'90,000원',parentElement:parent};assert.equal(c.translateBillboardAmount(amount),true);assert.equal(amount.nodeValue,'90,000 KRW');
  unit.nodeValue='원';dialog.textContent='Unrelated dialog';assert.equal(c.translateBillboardAmount(unit),false);
  dialog.textContent='Billboard request';c.location.pathname='/en/input';assert.equal(c.translateBillboardAmount(unit),false);
  c.location.pathname='/en/donate';
  for (const days of ['1','3','7','15']) {
    value.nodeValue=days;
    unit.nodeValue='일';
    assert.equal(c.translateBillboardAmount(unit),true);
    assert.equal(unit.nodeValue,days==='1'?' day':' days');
    assert.equal(value.nodeValue,days);
  }
});

test('billboard user messages remain untouched by the UI translator', () => {
  const c=vm.createContext({location:{pathname:'/en/info'},inOwnUi:()=>false,HANGUL:/[가-힣]/});
  vm.runInContext(source.slice(source.indexOf('  function isPlayerNameContext('),source.indexOf('  // Compact boss-viability')),c);
  vm.runInContext(source.slice(source.indexOf('  function normKey('),source.indexOf('  var ATTRS')),c);
  // The message deliberately matches a UI translation: the earlier element
  // pass must preserve it, not just the later individual text-node pass.
  const raw='현재 인게임 크리티컬 확률이 {{crit}}%입니다.';
  const p={closest:()=>({}),matches:s=>s==='span.min-w-0.flex-1.truncate.text-xs',children:[],textContent:raw};
  assert.equal(c.isPlayerNameContext({parentElement:p}),true);
  c.tryElementTranslate(p,{dict});assert.equal(p.textContent,raw);
  c.location.pathname='/en/cube-fire';assert.equal(c.isPlayerNameContext({parentElement:p}),false);
  c.tryElementTranslate(p,{dict});assert.equal(p.textContent,dict[raw]);
});

test('December equipment and simulator copy preserves interpolation and numeric meaning', () => {
  const convertedUnits = new Set(['메소 재설정 · 1회 300만 메소','예산 (억 메소)','예산(억)메소']);
  for (const [ko,en] of Object.entries(read('data/overrides/2026-12-12.json'))) {
    assert.equal(patch[ko],en,ko);
    assert.equal(ctx.translateString(ko),en,ko);
    assert.doesNotMatch(en,/[가-힣]/,ko);
    assert.deepEqual((en.match(/{{[^}]+}}/g)||[]).sort(),(ko.match(/{{[^}]+}}/g)||[]).sort(),ko);
    if (!convertedUnits.has(ko)) assert.deepEqual(en.match(/\d+(?:,\d{3})*(?:\.\d+)?/g),ko.match(/\d+(?:,\d{3})*(?:\.\d+)?/g),ko);
    assert.ok(ctx.translateString(en) === null || ctx.translateString(en) === en,en);
  }
  assert.equal(ctx.koreanNumberToEnglish('300만'),'3,000,000');
  assert.equal(ctx.koreanNumberToEnglish('1억'),'100,000,000');
  assert.match(patch['메소 재설정 · 1회 300만 메소'],/3,000,000 mesos per use/);
  assert.equal(patch['예산 (억 메소)'],'Budget (100M mesos)');
});

test('equipment diagnostic templates translate changing sample ranges and flame references', () => {
  for (const [ko,en] of [
    ['10만 근처 표본 (9.5만~10.5만)','Samples near 100,000 (95,000–105,000)'],
    ['8.5만 근처 표본 (표본 부족 · 표본 적음)','Samples near 85,000 (Insufficient samples · Small sample)'],
    ['13.5만 근처 표본 (12만~14만 · 표본 적음)','Samples near 135,000 (120,000–140,000 · Small sample)'],
    ['1추 환산 (실제 2추)','Flame 1 equivalent (actual: Flame 2)'],
    ['1추 환산 (실제 공마추옵 없음)','Flame 1 equivalent (actual: No ATT/MATT Bonus Stats)'],
    ['렙제 보정 (보정 전 1,234급)','Level-adjusted (before adjustment: 1,234)'],
    ['칠흑 · 교체 시 추가 (장비 1개 기준)\nHP +500','Pitched Boss · Gained on replacement (per 1 item)\nHP +500'],
    ['광휘 · 교체 시 감소 (장비 1개 기준)\nHP -500','Brilliant Boss · Lost on replacement (per 1 item)\nHP -500'],
    ['스타포스 수치 비교','Star Force Stat Comparison'],
  ]) {
    assert.equal(ctx.translateString(ko),en,ko);
    assert.ok(ctx.translateString(en) === null || ctx.translateString(en) === en,en);
  }
  for (const text of ['추','위 ','성 → ','1추친구','10만 근처 캐릭터']) assert.equal(ctx.builtinRules(text,{dict}),null,text);
});

test('new API refresh warning retains changing critical rates and setting labels', () => {
  for (const setting of ['', '(Boss)']) for (const crit of ['99.5','101']) {
    const ko='API 갱신 세팅기준'+setting+' 크리티컬 확률이 '+crit+'%입니다.(경고문과 달리 인게임이 100%라면 캐시샵 접속 후 갱신 버튼을 눌러주세요.)';
    const en='Critical Rate at the last API refresh'+(setting?' '+setting:'')+': '+crit+'%. If the in-game value is 100%, enter the Cash Shop, then refresh.';
    assert.equal(ctx.translateString(ko),en);
    assert.deepEqual(en.match(/[\d.]+%/g),ko.match(/[\d.]+%/g));
  }
});

test('upgrade and budget fragments retain live value nodes and stay scoped', () => {
  const c=vm.createContext({location:{pathname:'/en/starforce'}});
  vm.runInContext(source.slice(source.indexOf('  function translateUpgradeFragment('),source.indexOf('  // Currency and day units')),c);
  const parts=['예산 내 ','17','성 → ','22','성 달성 확률 '].map(nodeValue=>({nodeType:3,nodeValue}));
  const p={tagName:'P',getAttribute:()=> 'polite',childNodes:parts,closest:()=>true};
  parts.forEach((n,i)=>{n.parentElement=p;n.previousSibling=parts[i-1];c.translateUpgradeFragment(n);});
  assert.equal(parts.map(n=>n.nodeValue).join(''),'Within budget: 17★ → 22★ success probability: ');
  parts[1].nodeValue='18';parts[3].nodeValue='25';parts.forEach(n=>c.translateUpgradeFragment(n));
  assert.equal(parts.map(n=>n.nodeValue).join(''),'Within budget: 18★ → 25★ success probability: ');
  assert.equal(p.childNodes,parts);
  c.location.pathname='/en/info';parts[2].nodeValue='위 · ';
  assert.equal(c.translateUpgradeFragment(parts[2]),true);assert.equal(parts[2].nodeValue,'. · ');
  parts[2].nodeValue='위 ';c.location.pathname='/en/input';assert.equal(c.translateUpgradeFragment(parts[2]),false);
  c.location.pathname='/en/info';parts[1].nodeValue='IGN';assert.equal(c.translateUpgradeFragment(parts[2]),false);
});

test('December skill names and new feature labels agree in both passes', () => {
  for (const [ko,en] of Object.entries(read('data/overrides/2026-12-25.json'))) {
    assert.equal(patch[ko],en,ko);
    assert.equal(ctx.translateString(ko),en,ko);
    assert.doesNotMatch(en,/[가-힣]/);
    assert.ok(ctx.translateString(en) === null || ctx.translateString(en) === en,en);
  }
  assert.equal(patch['[천령] 멸식'],'[Divine Will] Final Rest');
  assert.equal(patch['린 어센트'],'Wild Hunt');
  assert.equal(patch['프론트라인 포트리스'],'Frontline Fortress');
  assert.equal(patch['토렌트'],'Chain Arts: Cyclone');
  assert.equal(patch['매서커'],'Chain Arts: Grand Arsenal');
  assert.equal(patch['시아 스킬3'],'Stellar Remnants');
  assert.equal(patch['에렐 스킬3'],'Geis of Lugh');
  assert.equal(patch['어센틱 스펙트럼 시뮬레이터'],'Sacred Spectrum Simulator');
});

test('Potential tables keep decimal precision, whitespace and level caps', () => {
  for (const stat of ['STR','DEX','INT','LUK']) for (const amount of [1,2]) {
    const table='\nSTR +20    0.02488%\n최대 MP +100    0.1200%\n캐릭터 기준 9레벨 당 '+stat+' +'+amount+' (최대 300레벨)    6.09199%\n    ';
    const translated=ctx.translateString(table);
    assert.equal(translated,'\nSTR +20    0.02488%\nMax MP +100    0.1200%\nPer 9 character levels: '+stat+' +'+amount+' (up to Lv. 300)    6.09199%\n    ');
    assert.deepEqual(translated.match(/[\d.]+%/g),table.match(/[\d.]+%/g));
  }
});

test('guild DPS and member counts preserve guild names and distinguish the two rankings', () => {
  assert.equal(ctx.translateString('넥슨 길드원 220명 중 205명 집계'),'205 of 220 members on Nexon’s roster counted');
  assert.equal(ctx.translateString('길드 DPS 합계 TOP 30'),'Top 30 guilds · Total DPS');
  assert.equal(ctx.translateString('상위 5명 DPS 합계 TOP 8'),'Top 8 guilds · Top 5 combined DPS');
  assert.equal(ctx.translateString('길드 길드 랭킹 보기'),'길드 guild rankings');
  assert.equal(ctx.translateString('성장 환산 보기'),'성장 equivalent stats');
  const c=vm.createContext({location:{pathname:'/en/challengers-guild'}});
  vm.runInContext(source.slice(source.indexOf('  function isPlayerNameContext('),source.indexOf('  var BADGE_TITLES')),c);
  for(const href of ['/total-ranking?worldType=x&guildName=test','/info?name=test']){
    assert.equal(c.isPlayerNameContext({parentElement:{tagName:'A',getAttribute:()=>href}}),true);
  }
});

test('Spectrum rolls and farming EXP headers stay in context', () => {
  const c=vm.createContext({location:{pathname:'/en/simulator/spectrum'}});
  vm.runInContext(source.slice(source.indexOf('  function translateUpgradeFragment('),source.indexOf('  // Currency and day units')),c);
  const fragment=(nodeValue,tagName='SPAN')=>{
    const node={nodeValue,parentElement:{tagName}};
    c.translateUpgradeFragment(node);
    return node.nodeValue;
  };
  assert.equal(fragment('자동 강화'),'Auto-enhance');
  assert.equal(fragment('공격력','text'),'ATT');
  assert.equal(fragment('공격력'),'공격력');
  assert.equal(ctx.translateString('1,054회차 강화 결과'),'Attempt 1,054');
  c.location.pathname='/en/exp/monster';
  assert.equal(fragment('버닝','TH'),'Burning Field');
  assert.equal(fragment('Challenger','TH'),'Burning Field');
  assert.equal(fragment('2.5소재','TH'),'2.5 × 30 min');
  assert.equal(fragment('1재획','TH'),'1 × 120 min');
  assert.equal(fragment('Challenger'),'Challenger');
  c.location.pathname='/en/simulator/soul';
  assert.equal(fragment('자동 강화'),'자동 강화');
  assert.equal(fragment('버닝','TH'),'버닝');
});

test('retired bookmarks use the saved language and manual region without losing the query or hash', () => {
  for (const path of ['/ko/input','/ko/manual/input/', '/ko/manual/hexa', '/ko/optimizer','/ko/result']) {
    const h = localeHarness(path,'en');
    h.ctx.readSiteRegion = () => ({region:'jms'});
    const page = path.split('/').filter(Boolean).pop();
    assert.equal(h.ctx.restoreLocale(),true);
    assert.equal(h.redirected(),'/en/jms/manual/'+page+'?manual=true#boss');
  }
  for (const path of ['/en/result','/en/hexa','/en/optimizer','/en/manual/input/history','/en/jms/manual/result','/en/gms/manual/input']) {
    const h = localeHarness(path,'en');
    h.ctx.location.search = '?name=Example';
    assert.equal(h.ctx.restoreLocale(),false,path);
    assert.equal(h.redirected(),undefined);
  }
});

test('December 31 labels preserve placeholders, combat values and replay names', () => {
  for (const [ko,en] of Object.entries(read('data/overrides/2026-12-31.json'))) {
    assert.equal(patch[ko],en);
    assert.equal(ctx.translateString(ko),en);
    assert.doesNotMatch(en,/[가-힣]/);
    assert.deepEqual(en.match(/{{\w+}}/g),ko.match(/{{\w+}}/g));
  }
  for (const [ko,en] of [
    ['10만 근처 표본 (9.5만~10.5만 · 옆 구간 가중 반영)','Samples near 100,000 (95,000–105,000 · Weighted nearby ranges)'],
    ['10만 근처 표본 (표본 부족) · 전사 직업군 (1,234명) · 모자·무기·보조·엠블렘은 히어로 기록 우선','Samples near 100,000 (Insufficient samples) · Warrior (1,234) · Prefer Hero records for hat, weapon, secondary and emblem'],
    ['챌린저스 기준으로는 12.5만 이상 표본이 부족합니다. 더 높은 구간은 기준 서버를 「일반」으로 바꿔 확인해 보세요.','On Challengers, 125,000 and above lack samples. Switch the reference server to Normal for higher ranges.'],
    ['DPS 순서(관리자) · 가나 7기(2026-12-27) 리플레이 · 지금 레벨에서 시작 · 기운 1개당 DPS 상승이 큰 순','DPS order (admin) · 가나 · Season 7 (2026-12-27) · Current level · Highest DPS gain per Sol Erda first'],
    ['어센트(120초 3번째 / 1사이클 1번째), Origin(120초 2번째 / 1사이클 4번째)','Ascent (120s #3 / 1 cycle #1), Origin (120s #2 / 1 cycle #4)'],
    ['펫장비 프리셋이 "마력" 세팅으로 되어있습니다. 현재 캐릭터와 다른 것 같습니다.','Pet equipment is set for Magic Attack. Check the preset for this character.'],
    ['API 갱신 세팅기준 보스세팅 크리티컬 확률이 99.5%입니다.(경고문과 달리 인게임이 100%라면 캐시샵 접속 후 갱신 버튼을 눌러주세요.)','Critical Rate at the last API refresh (Bossing): 99.5%. If the in-game value is 100%, enter the Cash Shop, then refresh.'],
  ]) assert.equal(ctx.translateString(ko),en,ko);
});

test('Ren translates only in class labels on the two ranking pages', () => {
  const c=vm.createContext({location:{pathname:'/en/challenge_2'}});
  vm.runInContext(source.slice(source.indexOf('  function translateStatisticsFragment('),source.indexOf('  function translateDurationFragment(')),c);
  for (const path of ['/en/challenge_2','/en/punchking-season3']) {
    c.location.pathname=path;
    const node={nodeValue:'렌',parentElement:{closest:()=>true,matches:()=>false}};
    assert.equal(c.translateStatisticsFragment(node),false);
    assert.equal(node.nodeValue,'렌');
    node.parentElement.matches=()=>true;
    assert.equal(c.translateStatisticsFragment(node),true);
    assert.equal(node.nodeValue,'Ren');
  }
});
