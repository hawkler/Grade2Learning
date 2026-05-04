import { useEffect, useMemo, useState, type FormEvent } from "react";

type SubjectKey = "chinese" | "math" | "english" | "science";
type ScreenKey = "world" | "quiz" | "mistakes" | "rewards" | "parent" | "report";
type MistakeStatus = "focus" | "reviewing" | "mastered";

type QuestionKind = "选择" | "填空" | "阅读理解" | "判断" | "Odd one out" | "Read and write" | "Reading";

type Question = {
  id: string;
  subject: SubjectKey;
  kind: QuestionKind;
  stem: string;
  passage?: string;
  choices: string[];
  answer: string;
  explanation: string;
  misconception: string;
  knowledgePoint: string;
  difficulty: 1 | 2 | 3;
};

type SubjectContent = {
  name: string;
  zone: string;
  icon: string;
  progress: number;
  position: string;
  color: string;
  objective: string;
  questions: Question[];
};

type RewardRule = {
  id: string;
  label: string;
  minScore: number;
  maxScore: number;
  points: number;
  minutes: number;
};

type RewardStoreItem = {
  id: string;
  name: string;
  category: string;
  cost: number;
  timeCost: number;
  stock: number;
  needsConfirm: boolean;
};

type ParentSettings = {
  childName: string;
  dailyMinutes: number;
  dailyPointCap: number;
  weeklyGameLimit: number;
  mistakeClearPoints: number;
  rewardRules: RewardRule[];
  store: RewardStoreItem[];
};

type LedgerEntry = {
  id: string;
  label: string;
  points: number;
  createdAt: string;
};

type TimeCoupon = {
  id: string;
  label: string;
  minutes: number;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
};

type Redemption = {
  id: string;
  itemId: string;
  itemName: string;
  cost: number;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
};

type MistakeBookItem = {
  id: string;
  question: Question;
  wrongAnswer: string;
  errorCount: number;
  masteredStreak: number;
  status: MistakeStatus;
  lastWrongAt: string;
};

type LearningStats = {
  todayMinutes: number;
  streak: number;
  completed: Record<string, boolean>;
  completedRounds: Record<SubjectKey, number>;
  quizHistory: Array<{
    id: string;
    subject: SubjectKey;
    score: number;
    correct: number;
    total: number;
    createdAt: string;
  }>;
  badges: string[];
};

type QuizProgress = {
  subject: SubjectKey;
  round: number;
  index: number;
  answers: Record<string, string>;
  bossArmed: boolean;
  bossDefeated: boolean;
  updatedAt: string;
};

type QuizProgressMap = Record<string, QuizProgress>;

type SceneConfig = {
  className: string;
  terrain: string;
  monster: string;
  boss: string;
  chest: string;
  monsterKind: MinecraftActorKind;
  bossKind: MinecraftActorKind;
};

type MinecraftActorKind = "steve" | "zombie" | "skeleton" | "creeper" | "cave-spider" | "slime" | "pillager" | "witch" | "warden" | "magmacube";

type QuestionReward = {
  points: number;
  minutes: number;
  label: string;
  tone: "normal" | "rare" | "gold";
};

type MonsterEncounter = {
  name: string;
  kind: MinecraftActorKind;
};

const subjectOrder: SubjectKey[] = ["chinese", "math", "english", "science"];
const MAX_ROUNDS = 100;
const QUESTIONS_PER_ROUND = 9;
const QUESTION_BANK_SIZE = MAX_ROUNDS * QUESTIONS_PER_ROUND;
const QUESTION_BANK_EXTRA = 180;
const QUESTION_BANK_TARGET = QUESTION_BANK_SIZE + QUESTION_BANK_EXTRA;
const PARENT_PASSWORD = "850322";
const zeroRounds: Record<SubjectKey, number> = { chinese: 0, math: 0, english: 0, science: 0 };

const sceneConfigs: Record<SubjectKey, SceneConfig> = {
  chinese: { className: "forest", terrain: "语文之林", monster: "僵尸", boss: "苦力怕", chest: "森林宝箱", monsterKind: "zombie", bossKind: "creeper" },
  math: { className: "mineshaft", terrain: "数学矿洞", monster: "洞穴蜘蛛", boss: "巨大洞穴蜘蛛", chest: "矿洞宝箱", monsterKind: "cave-spider", bossKind: "cave-spider" },
  english: { className: "village", terrain: "英语村庄", monster: "骷髅", boss: "僵尸队长", chest: "村庄宝箱", monsterKind: "skeleton", bossKind: "zombie" },
  science: { className: "lab", terrain: "科学实验室", monster: "史莱姆", boss: "岩浆怪", chest: "实验宝箱", monsterKind: "slime", bossKind: "magmacube" }
};

const subjects: Record<SubjectKey, SubjectContent> = {
  chinese: {
    name: "语文",
    zone: "语文之林",
    icon: "书",
    progress: 0,
    position: "zone-chinese",
    color: "green",
    objective: "阅读理解、词语搭配、完整句表达",
    questions: [
      q("c1", "chinese", "选择", "“寻找”的“寻”读音正确的是哪一个？", ["xun", "xun2", "xing", "shun"], "xun2", "“寻”读 xun2，意思是找。遇到不确定的读音，可以先联系熟悉的词语“寻找”。", "把形近字或拼音声调混在一起。", "生字读音", 1),
      q("c2", "chinese", "选择", "下面哪个词语最适合填入句子：小鸟在树枝上（  ）地唱歌。", ["难过", "欢快", "安静", "寒冷"], "欢快", "唱歌通常给人高兴、轻松的感觉，所以“欢快地唱歌”搭配最自然。", "只看单个词，没有读完整句话。", "词语搭配", 1),
      q("c3", "chinese", "选择", "读句子“河水哗哗地流着”，这里“哗哗”表示什么？", ["颜色", "声音", "数量", "方向"], "声音", "“哗哗”是拟声词，模仿水流的声音。", "把拟声词误认为形容颜色。", "拟声词", 1),
      q("c4", "chinese", "选择", "下面哪个句子把事情说完整了？", ["小明。", "跑得很快。", "小明在操场上跑步。", "在操场上。"], "小明在操场上跑步。", "完整句子通常要说清谁、在哪里、做什么。", "只写了人物或地点，句子不完整。", "完整句", 2),
      q("c5", "chinese", "选择", "如果问题是“小鹿为什么停下来？”，回答时最需要写清楚什么？", ["颜色", "原因", "声音", "名字"], "原因", "“为什么”是在问原因，回答要用“因为……”说清楚。", "看见问题就抄句子，没有判断问题类型。", "阅读理解", 2),
      q("c6", "chinese", "Reading", "短文说小河为什么变清了？", ["下了一场雨", "大家把垃圾捡走了", "小鱼游走了", "风停了"], "大家把垃圾捡走了", "题目问原因，要回到短文里找“因为/原来/后来”等线索。这里是大家清理了垃圾，所以小河变清。", "只看表面词，没有抓原因句。", "阅读理解", 3, "周末，孩子们发现小河边有许多纸片和塑料袋。大家一起把垃圾捡走，还做了一块“请爱护小河”的木牌。过了几天，小河又能看见小鱼了。")
    ]
  },
  math: {
    name: "数学",
    zone: "数学矿洞",
    icon: "镐",
    progress: 0,
    position: "zone-math",
    color: "blue",
    objective: "口算、应用题、时间、图形与数感",
    questions: [
      q("m1", "math", "选择", "46 + 28 = ?", ["64", "72", "74", "84"], "74", "先算个位 6 + 8 = 14，写 4 进 1；十位 4 + 2 + 1 = 7，所以是 74。", "个位进位后忘记给十位加 1。", "两位数进位加法", 1),
      q("m2", "math", "选择", "72 - 35 = ?", ["37", "47", "43", "27"], "37", "个位 2 不够减 5，向十位借 1 个十，12 - 5 = 7；十位剩 6，6 - 3 = 3，所以是 37。", "借位后十位没有减少。", "两位数退位减法", 1),
      q("m3", "math", "选择", "一盒有 8 支铅笔，4 盒一共有多少支？", ["12", "24", "32", "48"], "32", "4 盒就是 4 个 8，相加 8 + 8 + 8 + 8 = 32。", "把“4 盒”看成加 4。", "乘法意义", 1),
      q("m4", "math", "选择", "小明有 50 个方块，送给同学 17 个，还剩多少个？", ["33", "43", "37", "67"], "33", "问“还剩”用减法，50 - 17 = 33。", "看到两个数就相加，没看问题。", "减法应用题", 2),
      q("m5", "math", "选择", "分针指向 6，表示多少分？", ["6 分", "12 分", "30 分", "60 分"], "30 分", "钟面上每大格是 5 分，分针指向 6，就是 6 个 5 分，等于 30 分。", "把数字 6 直接当 6 分。", "认识时间", 2),
      q("m6", "math", "选择", "3 个十和 5 个一组成的数是？", ["305", "53", "35", "30"], "35", "3 个十是 30，5 个一是 5，合起来是 35。", "把十位和个位位置写反。", "数位组成", 3)
    ]
  },
  english: {
    name: "英语",
    zone: "英语村庄",
    icon: "话",
    progress: 0,
    position: "zone-english",
    color: "amber",
    objective: "典范英语 / myON：odd one out、read and write、阅读理解",
    questions: [
      q("e1", "english", "Odd one out", "Odd one out: whisper / shout / murmur / playground", ["whisper", "shout", "murmur", "playground"], "playground", "whisper、shout、murmur 都是“说话/发声方式”，playground 是地点，所以它不是同一类。", "只看是否认识单词，没有先找共同类别。", "Vocabulary grouping", 2),
      q("e2", "english", "Odd one out", "Odd one out: furious / delighted / nervous / lantern", ["furious", "delighted", "nervous", "lantern"], "lantern", "furious、delighted、nervous 都表示情绪，lantern 是物品。", "把高级情绪词当成普通形容词，没有识别词义类别。", "Emotion words", 2),
      q("e3", "english", "Read and write", "Read and write: The little fox was ____ because it could not find its den.", ["worried", "smooth", "borrow", "above"], "worried", "句子说小狐狸找不到洞穴，所以它会 worried。空格需要形容情绪的词。", "没有根据 because 后面的原因推断情绪。", "Context clues", 2),
      q("e4", "english", "Read and write", "Read and write: Dad asked Ben to ____ the map before they entered the cave.", ["fold", "brave", "golden", "quiet"], "fold", "asked Ben to 后面需要动词原形。fold the map 是“把地图折起来”。", "没有判断空格词性，把形容词放进动词位置。", "Verb in context", 3),
      q("e5", "english", "Reading", "Why did Maya put stones beside the path?", ["To help her find the way back", "To feed the birds", "To build a tall tower", "To make the river deeper"], "To help her find the way back", "Maya 放石头是为了做标记。阅读题要找角色动作背后的目的。", "看到 stones 就联想到 build，没有回到短文找目的。", "Reading comprehension", 3, "Maya walked into the woods to look for blue feathers. The trees all looked the same, so she put a small white stone beside the path every few steps. When the sky became dark, the stones helped her find the way home."),
      q("e6", "english", "Reading", "What does “relieved” mean in the story?", ["no longer worried", "very hungry", "full of paint", "moving quickly"], "no longer worried", "故事里 Sam 先担心小狗不见了，后来听到铃声找到它，所以 relieved 表示“不再担心，松了一口气”。", "孤立背单词，没有结合前后情绪变化。", "Inference from story", 3, "Sam could not find his puppy after lunch. He looked under the table and behind the sofa. Then he heard a tiny bell near the garden gate. Sam saw the puppy there and felt relieved."),
      q("e7", "english", "Read and write", "Read and write: The rabbit squeezed ____ the narrow gap under the fence.", ["through", "because", "shiny", "collect"], "through", "squeezed through 表示“挤过”。narrow gap 是狭窄缝隙，最适合 through。", "没有注意动词短语搭配。", "Prepositions", 3),
      q("e8", "english", "Odd one out", "Odd one out: chapter / paragraph / sentence / thunder", ["chapter", "paragraph", "sentence", "thunder"], "thunder", "chapter、paragraph、sentence 都是文本结构，thunder 是自然声音。", "没有识别阅读术语这一组。", "Reading vocabulary", 3)
    ]
  },
  science: {
    name: "科学",
    zone: "科学实验室",
    icon: "瓶",
    progress: 0,
    position: "zone-science",
    color: "purple",
    objective: "观察、证据、材料、植物与水的变化",
    questions: [
      q("s1", "science", "选择", "冰变成水，这种变化叫？", ["燃烧", "融化", "生长", "发光"], "融化", "冰受热后从固体变成液体，这叫融化。", "把不同自然现象的名称混淆。", "物态变化", 1),
      q("s2", "science", "选择", "植物生长最需要下面哪组条件？", ["阳光、水、空气", "糖果、玩具、电视", "石头、纸、铅笔", "火、烟、沙子"], "阳光、水、空气", "植物通常需要阳光、水、空气和合适的温度才能健康生长。", "把生活物品当成植物需要的条件。", "植物生长", 1),
      q("s3", "science", "选择", "下面哪种材料通常最容易导热？", ["金属", "纸", "棉花", "木头"], "金属", "金属导热比较快，所以锅常用金属做。", "只看材料是否硬，没有想到导热。", "材料特性", 2),
      q("s4", "science", "选择", "做观察记录时，最重要的是？", ["写自己看到的变化", "只写想象的故事", "抄别人的答案", "画游戏地图"], "写自己看到的变化", "科学观察要记录真实看到的现象，比如颜色、大小、时间变化。", "把猜想当成观察结果。", "科学观察", 1),
      q("s5", "science", "选择", "磁铁可以吸引下面哪种物体？", ["铁钉", "纸片", "塑料尺", "橡皮"], "铁钉", "磁铁能吸引铁、镍等材料，铁钉通常含铁。", "认为磁铁能吸所有硬东西。", "磁铁性质", 2),
      q("s6", "science", "选择", "下面哪一种说法更像科学结论？", ["因为 A 杯水更热，所以冰化得更快。", "我觉得 A 杯比较厉害。", "B 杯颜色好看。", "冰想去 A 杯。"], "因为 A 杯水更热，所以冰化得更快。", "科学结论要有原因和证据，不是随便猜。", "用感受代替证据。", "证据推理", 3)
    ]
  }
};

const defaultSettings: ParentSettings = {
  childName: "薯条",
  dailyMinutes: 50,
  dailyPointCap: 120,
  weeklyGameLimit: 120,
  mistakeClearPoints: 10,
  rewardRules: [
    { id: "r90", label: "90 分以上", minScore: 90, maxScore: 100, points: 30, minutes: 20 },
    { id: "r80", label: "80-89 分", minScore: 80, maxScore: 89, points: 20, minutes: 10 },
    { id: "r70", label: "70-79 分", minScore: 70, maxScore: 79, points: 10, minutes: 0 },
    { id: "r0", label: "70 分以下", minScore: 0, maxScore: 69, points: 5, minutes: 0 }
  ],
  store: [
    { id: "store-game-30", name: "Minecraft 30 分钟", category: "游戏时长", cost: 60, timeCost: 30, stock: 4, needsConfirm: true },
    { id: "store-game-60", name: "周末 Minecraft 60 分钟", category: "游戏时长", cost: 110, timeCost: 60, stock: 2, needsConfirm: true },
    { id: "store-snack", name: "自选小零食", category: "小奖品", cost: 45, timeCost: 0, stock: 3, needsConfirm: true },
    { id: "store-outing", name: "周末亲子活动", category: "外出活动", cost: 180, timeCost: 0, stock: 1, needsConfirm: true }
  ]
};

const defaultStats: LearningStats = {
  todayMinutes: 0,
  streak: 0,
  completed: { quiz: false, mistakes: false },
  completedRounds: zeroRounds,
  quizHistory: [],
  badges: []
};

const initialLedger: LedgerEntry[] = [];

const initialCoupons: TimeCoupon[] = [];

const monsterEncounters: MonsterEncounter[] = [
  { name: "僵尸", kind: "zombie" },
  { name: "骷髅", kind: "skeleton" },
  { name: "苦力怕", kind: "creeper" },
  { name: "洞穴蜘蛛", kind: "cave-spider" },
  { name: "史莱姆", kind: "slime" },
  { name: "岩浆怪", kind: "magmacube" },
  { name: "监守者", kind: "warden" },
  { name: "掠夺者", kind: "pillager" },
  { name: "女巫", kind: "witch" }
];

const questionBankCache: Partial<Record<SubjectKey, Question[]>> = {};

function stableHash(seed: string) {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function arrangedChoices(id: string, choices: string[], answer: string) {
  const uniqueChoices = Array.from(new Set(choices));
  if (!uniqueChoices.includes(answer)) uniqueChoices.unshift(answer);
  if (uniqueChoices.length <= 1) return uniqueChoices;

  const mixed = [...uniqueChoices];
  let seed = stableHash(`${id}|${answer}|${uniqueChoices.join("|")}`);
  for (let index = mixed.length - 1; index > 0; index -= 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const target = seed % (index + 1);
    [mixed[index], mixed[target]] = [mixed[target], mixed[index]];
  }

  const preferredAnswerIndex = stableHash(`${id}|answer-position`) % mixed.length;
  const currentAnswerIndex = mixed.indexOf(answer);
  if (currentAnswerIndex >= 0 && currentAnswerIndex !== preferredAnswerIndex) {
    [mixed[currentAnswerIndex], mixed[preferredAnswerIndex]] = [mixed[preferredAnswerIndex], mixed[currentAnswerIndex]];
  }
  return mixed;
}

function q(
  id: string,
  subject: SubjectKey,
  kind: QuestionKind,
  stem: string,
  choices: string[],
  answer: string,
  explanation: string,
  misconception: string,
  knowledgePoint: string,
  difficulty: Question["difficulty"],
  passage?: string
): Question {
  return { id, subject, kind, stem, passage, choices: arrangedChoices(id, choices, answer), answer, explanation, misconception, knowledgePoint, difficulty };
}

function nowId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const save = (next: T | ((current: T) => T)) => {
    setValue((current) => {
      const resolved = typeof next === "function" ? (next as (current: T) => T)(current) : next;
      window.localStorage.setItem(key, JSON.stringify(resolved));
      return resolved;
    });
  };

  return [value, save] as const;
}

function scoreToRule(score: number, rules: RewardRule[]) {
  return rules.find((rule) => score >= rule.minScore && score <= rule.maxScore) ?? rules[rules.length - 1];
}

function clampRound(round: number) {
  return Math.min(MAX_ROUNDS, Math.max(1, round));
}

function getCompletedRounds(stats: LearningStats) {
  return { ...zeroRounds, ...(stats.completedRounds ?? {}) };
}

function quizProgressKey(subject: SubjectKey, round: number) {
  return `${subject}-${round}`;
}

function buildQuestionRound(subject: SubjectKey, round: number): Question[] {
  const bank = getSubjectQuestionBank(subject);
  const start = (clampRound(round) - 1) * QUESTIONS_PER_ROUND;
  return bank.slice(start, start + QUESTIONS_PER_ROUND);
}

function deterministicShuffle<T>(items: T[], seedText: string) {
  const mixed = [...items];
  let seed = stableHash(seedText);
  for (let index = mixed.length - 1; index > 0; index -= 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const target = seed % (index + 1);
    [mixed[index], mixed[target]] = [mixed[target], mixed[index]];
  }
  return mixed;
}

function pick<T>(items: T[], index: number) {
  return items[index % items.length];
}

function bankModeFor(subject: SubjectKey, bankIndex: number) {
  const bankRound = Math.floor(bankIndex / QUESTIONS_PER_ROUND) + 1;
  const slot = bankIndex % QUESTIONS_PER_ROUND;
  const modes = deterministicShuffle(Array.from({ length: 12 }, (_, index) => index), `${subject}-bank-round-${bankRound}`);
  return modes[slot];
}

function bankDifficulty(bankIndex: number): Question["difficulty"] {
  const slot = (bankIndex % QUESTIONS_PER_ROUND) + 1;
  return (slot <= 3 ? 1 : slot <= 6 ? 2 : 3) as Question["difficulty"];
}

function clockFromMinutes(totalMinutes: number) {
  return fmtTime(Math.floor(totalMinutes / 60), totalMinutes % 60);
}

function getSubjectQuestionBank(subject: SubjectKey): Question[] {
  if (!questionBankCache[subject]) {
    const builders: Record<SubjectKey, () => Question[]> = {
      chinese: buildChineseQuestionBank,
      math: buildMathQuestionBank,
      english: buildEnglishQuestionBank,
      science: buildScienceQuestionBank
    };
    const bank = builders[subject]();
    if (bank.length < QUESTION_BANK_SIZE) {
      throw new Error(`${subjects[subject].name}题库不足 ${QUESTION_BANK_SIZE} 道`);
    }
    const duplicatedIds = new Set<string>();
    const seenIds = new Set<string>();
    bank.forEach((question) => {
      if (seenIds.has(question.id)) duplicatedIds.add(question.id);
      seenIds.add(question.id);
    });
    if (duplicatedIds.size) {
      throw new Error(`${subjects[subject].name}题库存在重复题目编号`);
    }
    questionBankCache[subject] = bank;
  }
  return questionBankCache[subject]!;
}

function buildChineseQuestionBank(): Question[] {
  const forestScenes = ["云杉森林遗迹", "丛林神庙外墙", "河谷木桥", "古树图书馆", "迷雾竹林", "蘑菇岛小屋", "橡木哨塔", "竹林迷宫"];
  const pinyinSets = [
    { pinyin: "xun luo", word: "巡逻", wrongA: "驯鹿", wrongB: "顺路", sentence: "铁傀儡举着火把在村庄外" },
    { pinyin: "bao zang", word: "宝藏", wrongA: "包装", wrongB: "暴躁", sentence: "薯条在藤蔓后发现一张" },
    { pinyin: "jing ti", word: "警惕", wrongA: "静替", wrongB: "晶体", sentence: "听见苦力怕嘶嘶作响，薯条马上保持" },
    { pinyin: "zong ji", word: "踪迹", wrongA: "总计", wrongB: "足迹", sentence: "雪地上留下了末影人的" },
    { pinyin: "yin bi", word: "隐蔽", wrongA: "银币", wrongB: "硬笔", sentence: "古树根后有一条很" },
    { pinyin: "guan cha", word: "观察", wrongA: "关茶", wrongB: "棺材", sentence: "打开宝箱前，薯条先认真" },
    { pinyin: "xian jing", word: "陷阱", wrongA: "仙境", wrongB: "现金", sentence: "红石线旁边可能藏着" },
    { pinyin: "biao ji", word: "标记", wrongA: "表姐", wrongB: "标急", sentence: "薯条用火把给回家的路做" }
  ];
  const wordPinyinSets = [
    { word: "藏", phrase: "藏宝图", answer: "cang2", wrongA: "zang4", wrongB: "chang2", note: "这里表示隐藏、收藏，读 cang2。" },
    { word: "炸", phrase: "炸开的石门", answer: "zha4", wrongA: "za2", wrongB: "cha4", note: "爆炸、炸开里的“炸”读 zha4。" },
    { word: "结", phrase: "结实的木桥", answer: "jie1", wrongA: "jie2", wrongB: "ji1", note: "“结实”表示牢固，读 jie1 shi。" },
    { word: "只", phrase: "一只狼", answer: "zhi1", wrongA: "zhi3", wrongB: "zi1", note: "表示动物数量“一只”时读 zhi1。" },
    { word: "行", phrase: "一行火把", answer: "hang2", wrongA: "xing2", wrongB: "heng2", note: "表示排列成行时读 hang2。" },
    { word: "重", phrase: "重新摆好书架", answer: "chong2", wrongA: "zhong4", wrongB: "cong2", note: "“重新”的“重”读 chong2。" }
  ];
  const contextWords = [
    { word: "谨慎", answer: "小心认真", wrongA: "速度很快", wrongB: "声音很大", passage: "薯条走到黑森林入口，没有马上打开宝箱。他先绕着宝箱看了一圈，又用火把照了照地面，确认没有压力板才伸手。", clue: "先观察、确认没有压力板，说明做事小心认真。" },
    { word: "踪迹", answer: "留下来的痕迹", wrongA: "新的武器", wrongB: "很大的声音", passage: "雪地上有一串细细的脚印，旁边还有掉落的紫色粒子。薯条顺着这些踪迹，找到了末影人走过的小路。", clue: "脚印和粒子能帮助寻找路线，都是留下来的痕迹。" },
    { word: "隐蔽", answer: "不容易被发现", wrongA: "非常热闹", wrongB: "特别明亮", passage: "古树根后面有一道小门，被藤蔓和苔藓挡住。薯条举着火把找了好久，才发现这条隐蔽的小路。", clue: "被藤蔓挡住、找了好久才发现，说明不容易被发现。" },
    { word: "迟疑", answer: "拿不定主意", wrongA: "立刻行动", wrongB: "开心大笑", passage: "女巫丢下两瓶药水，一瓶发绿光，一瓶冒紫烟。薯条站在合成台前迟疑了一会儿，才决定先读药水标签。", clue: "他没有马上选，而是停了一会儿，说明拿不定主意。" },
    { word: "异常", answer: "和平常不一样", wrongA: "数量很多", wrongB: "颜色一定是红色", passage: "平时安静的书架后面突然传来咔哒声，墙上的红石灯也闪了三下。薯条觉得这里有些异常，便停下脚步。", clue: "声音和灯光都和平常不同，所以是异常。" }
  ];
  const titleSets = [
    { title: "火把路标", wrongA: "会唱歌的钻石剑", wrongB: "午饭里的南瓜派", passage: "薯条进森林前每隔几步插一支火把。天黑后，他沿着火把的亮光回到村庄，没有迷路。" },
    { title: "小心压力板", wrongA: "河水为什么变甜", wrongB: "羊毛屋顶的颜色", passage: "宝箱旁边有一块压力板，红石线通向墙角。薯条没有直接打开箱子，而是先用木板压住机关。" },
    { title: "古树后的风声", wrongA: "村民的新帽子", wrongB: "蜘蛛的早餐", passage: "藤蔓轻轻晃动，后面传来细小的风声。薯条拨开叶子，发现古树后藏着一条通道。" },
    { title: "狼群的脚印", wrongA: "熔炉里的蛋糕", wrongB: "下雨的书架", passage: "雪地上的脚印从羊圈一直通向河边。薯条跟着脚印走，找到了迷路的小狼。" }
  ];
  const questions: Question[] = [];

  for (let index = 0; index < QUESTION_BANK_TARGET; index += 1) {
    const serial = index + 1;
    const batch = Math.floor(index / QUESTIONS_PER_ROUND);
    const mode = bankModeFor("chinese", index);
    const difficulty = bankDifficulty(index);
    const scene = pick(forestScenes, batch + mode);
    const id = `chinese-bank-${serial}`;
    const code = `森林卷轴 ${serial}`;
    const pinyinSet = pick(pinyinSets, batch + mode);
    const wordPinyin = pick(wordPinyinSets, batch + mode * 2);
    const contextWord = pick(contextWords, batch + mode * 3);
    const titleSet = pick(titleSets, batch + mode);
    const markerA = 2 + ((batch + mode) % 5);
    const markerB = 4 + ((batch * 2 + mode) % 6);

    switch (mode) {
      case 0:
        questions.push(q(id, "chinese", "填空", `${code}：读短文，看拼音写词语。${pinyinSet.sentence}（${pinyinSet.pinyin}），他应该选哪个词？`, [pinyinSet.word, pinyinSet.wrongA, pinyinSet.wrongB, "钻石剑"], pinyinSet.word, `${pinyinSet.pinyin} 应写作“${pinyinSet.word}”。先读完整句，再根据 Minecraft 场景判断词义。`, "只看拼音相近，没有把词放回句子里理解。", `${code}·拼音结合语境`, difficulty, `在${scene}，薯条听见怪物声后停下脚步。他没有乱跑，而是先看火把、红石线和脚印。`));
        break;
      case 1:
        questions.push(q(id, "chinese", "选择", `${code}：看字选拼音。句子“薯条在${scene}找到${wordPinyin.phrase}”中，“${wordPinyin.word}”读音正确的是？`, [wordPinyin.answer, wordPinyin.wrongA, wordPinyin.wrongB, "zuan4"], wordPinyin.answer, wordPinyin.note, "多音字要结合词语意思，不能只凭平时最熟的读音。", `${code}·多音字读音`, difficulty));
        break;
      case 2:
        questions.push(q(id, "chinese", "阅读理解", `${code}：短文中“${contextWord.word}”最接近下面哪个意思？`, [contextWord.answer, contextWord.wrongA, contextWord.wrongB, "挖到很多矿石"], contextWord.answer, contextWord.clue, "孤立解释词语，没有根据前后文动作和结果推断。", `${code}·上下文词义`, difficulty, contextWord.passage));
        break;
      case 3:
        questions.push(q(id, "chinese", "选择", `${code}：事件排序。①薯条把战利品放进箱子 ②苦力怕靠近${scene}木桥 ③他插上“危险”木牌 ④他先用盾牌挡住爆炸。正确顺序是？`, ["②④①③", "②①④③", "④②③①", "①②④③"], "②④①③", "先出现危险，再处理危险，然后整理战利品，最后提醒别人。排序题要抓事情发展的先后。", "只看某个熟悉词语，没有按故事发展排。", `${code}·句子排序`, difficulty));
        break;
      case 4:
        questions.push(q(id, "chinese", "阅读理解", `${code}：根据短文，薯条为什么没有立刻打开${scene}的宝箱？`, ["他发现箱子旁边有压力板，担心有陷阱", "他不喜欢绿宝石", "他想先睡觉", "他要把箱子送给僵尸"], "他发现箱子旁边有压力板，担心有陷阱", "压力板和红石线都是陷阱线索，所以他先停下来观察。", "看到“宝箱”就猜打开，没有抓住危险线索。", `${code}·原因推断`, difficulty, `薯条在${scene}发现一个宝箱。箱子旁边有一块压力板，地面缝里还露出红石线。他没有立刻伸手，而是先绕到石柱后面观察。`));
        break;
      case 5:
        questions.push(q(id, "chinese", "填空", `${code}：选择“的、地、得”。薯条悄悄____靠近${scene}宝箱，闪亮____钻石剑被他握____很紧。`, ["地、的、得", "的、地、得", "得、的、地", "地、得、的"], "地、的、得", "“悄悄地”修饰动作；“闪亮的”修饰名词；“握得很紧”补充动作结果。", "没有看后面跟的是动作、名词，还是动作结果。", `${code}·的地得综合`, difficulty));
        break;
      case 6:
        questions.push(q(id, "chinese", "阅读理解", `${code}：下面哪个题目最适合这段 Minecraft 小故事？`, [titleSet.title, titleSet.wrongA, titleSet.wrongB, "末地城里的晚饭"], titleSet.title, `题目要概括主要事情。这段重点是“${titleSet.title}”，不是只抓一个不重要的道具。`, "只看见一个词就选标题，没有概括整段内容。", `${code}·概括标题`, difficulty, titleSet.passage));
        break;
      case 7:
        questions.push(q(id, "chinese", "阅读理解", `${code}：短文里“它”指的是什么？`, ["指南针", "僵尸", "蘑菇屋", "岩浆桶"], "指南针", "前一句写薯条拿出指南针，后一句说“它指向村庄”，所以“它”指指南针。", "没有回到前一句找代词指代的对象。", `${code}·代词指代`, difficulty, `薯条在${scene}迷了路。他拿出指南针，轻轻放在手心。它指向村庄的方向，帮助薯条避开了僵尸。`));
        break;
      case 8:
        questions.push(q(id, "chinese", "选择", `${code}：哪一句标点更正确？`, [`村民说：“薯条，先点亮第 ${markerA} 支火把。”`, `村民说：“薯条，先点亮第 ${markerA} 支火把”。`, `村民说，薯条先点亮第 ${markerA} 支火把。”`, `村民说：“薯条先点亮第 ${markerA} 支火把。`], `村民说：“薯条，先点亮第 ${markerA} 支火把。”`, "人物说话要用冒号和引号，句号放在后引号里面。", "引号、句号位置混乱。", `${code}·对话标点`, difficulty));
        break;
      case 9:
        questions.push(q(id, "chinese", "选择", `${code}：哪一句把薯条在${scene}的动作写得最具体？`, [`薯条举起第 ${markerB} 支火把，沿着苔石台阶慢慢走进神庙。`, "薯条走。", "那里很好玩。", "怪物很多很多很多。"], `薯条举起第 ${markerB} 支火把，沿着苔石台阶慢慢走进神庙。`, "具体句要写清人物、动作、地点和样子，让读者能想象画面。", "句子只写一两个词，信息不完整。", `${code}·具体表达`, difficulty));
        break;
      case 10:
        questions.push(q(id, "chinese", "选择", `${code}：句子“薯条仔细辨认铁傀儡留下的脚印”中，“辨认”最接近哪个意思？`, ["分辨并认出", "用力破坏", "马上睡觉", "随便乱猜"], "分辨并认出", "辨认是仔细分辨后认出来，和找脚印线索有关。", "只看见“认”字，没有理解整个词。", `${code}·近义词理解`, difficulty));
        break;
      default:
        questions.push(q(id, "chinese", "阅读理解", `${code} BOSS 题：结合短文，薯条最后为什么判断${scene}古树后面有秘密通道？`, ["藤蔓后有风声，地上还有被踩弯的草", "女巫告诉他答案", "箱子自己打开了", "他看见天空变蓝"], "藤蔓后有风声，地上还有被踩弯的草", "风声和被踩弯的草都是线索，合起来说明藤蔓后面可能有人走过、有空间。", "没有把多个线索合起来推理，只看单个词。", `${code}·Boss 线索推理`, difficulty, `古树守卫挡在${scene}深处。薯条发现一片藤蔓轻轻晃动，藤蔓后传来细小的风声。地上的草被踩弯，旁边还有一小块新鲜泥土。他没有乱砍树叶，而是用火把照亮藤蔓底部。`));
    }
  }

  return questions;
}

function buildMathQuestionBank(): Question[] {
  const mineScenes = ["深板岩矿井", "红石轨道站", "青金石大厅", "废弃矿道", "钻石闸门", "苔石矿井", "熔岩桥", "黑曜石仓库"];
  const materials = ["铁锭", "金锭", "红石粉", "青金石", "煤炭", "铜锭", "绿宝石", "钻石"];
  const questions: Question[] = [];

  for (let index = 0; index < QUESTION_BANK_TARGET; index += 1) {
    const serial = index + 1;
    const batch = Math.floor(index / QUESTIONS_PER_ROUND);
    const mode = bankModeFor("math", index);
    const difficulty = bankDifficulty(index);
    const scene = pick(mineScenes, batch + mode);
    const material = pick(materials, batch + mode);
    const id = `math-bank-${serial}`;
    const code = `矿洞任务 ${serial}`;
    const startTotal = (7 + ((batch + mode) % 4)) * 60 + pick([5, 10, 15, 20, 25, 35, 40, 45], batch + mode);
    const travel = 16 + ((batch * 3 + mode * 5) % 25);
    const repair = 9 + ((batch * 4 + mode * 2) % 18);
    const endTotal = startTotal + travel + repair;
    const row = 4 + ((batch + mode) % 6);
    const column = 5 + ((batch * 2 + mode) % 5);
    const broken = 2 + ((batch + mode) % 6);
    const patternBase = 3 + ((batch + mode) % 8);
    const patternStep = 2 + ((batch * 2 + mode) % 5);
    const oreA = 32 + ((batch * 7 + mode * 3) % 48);
    const used = 6 + ((batch + mode * 2) % 13);
    const found = 12 + ((batch * 5 + mode) % 27);
    const chestB = 18 + ((batch * 3 + mode) % 31);
    const more = 7 + ((batch + mode) % 14);
    const craftCost = 4 + ((batch + mode) % 6);
    const craftCount = 4 + ((batch * 2 + mode) % 7);
    const reserve = 5 + ((batch + mode * 3) % 18);
    const groups = 5 + ((batch + mode) % 8);
    const perGroup = 3 + ((batch * 2 + mode) % 7);
    const spare = 1 + ((batch + mode) % Math.max(2, perGroup));
    const swordDamage = 8 + ((batch + mode) % 7);
    const swordHits = 4 + ((batch * 2 + mode) % 5);
    const arrowDamage = 12 + ((batch + mode * 4) % 15);
    const shieldTotal = swordDamage * swordHits + arrowDamage + 38 + ((batch + mode) % 28);

    switch (mode) {
      case 0: {
        const answer = clockFromMinutes(endTotal);
        questions.push(q(id, "math", "选择", `${code}：薯条 ${clockFromMinutes(startTotal)} 坐矿车从${scene}出发，路上行驶 ${travel} 分钟，又修红石轨道 ${repair} 分钟才到钻石门。到达时是几点？`, [answer, clockFromMinutes(endTotal + 10), clockFromMinutes(startTotal + travel), clockFromMinutes(endTotal - 5)], answer, `先算两段时间 ${travel} + ${repair} = ${travel + repair} 分钟，再用开始时间加经过时间，得到 ${answer}。`, "只加第一段，或跨过整点时没有进 1 小时。", `${code}·两段时间计算`, difficulty));
        break;
      }
      case 1: {
        const closeTotal = (10 + ((batch + mode) % 3)) * 60 + pick([0, 10, 20, 30, 40, 50], batch + mode);
        const need = travel + repair + 8;
        const answer = clockFromMinutes(closeTotal - need);
        questions.push(q(id, "math", "选择", `${code}：${scene}的 Boss 门 ${clockFromMinutes(closeTotal)} 关闭。薯条从村庄到门口要 ${travel} 分钟，修好拉杆要 ${repair} 分钟，还要留 ${8} 分钟检查装备。最晚几点出发？`, [answer, clockFromMinutes(closeTotal - travel), clockFromMinutes(closeTotal - repair), clockFromMinutes(closeTotal - need + 15)], answer, `最晚出发时间要从关闭时间往前减：${travel} + ${repair} + 8 = ${need} 分钟，所以是 ${answer}。`, "只减路上时间，漏掉修拉杆和检查装备的时间。", `${code}·倒推时间`, difficulty));
        break;
      }
      case 2: {
        const answer = row * column - broken;
        questions.push(q(id, "math", "填空", `${code}：${scene}墙面有 ${row} 行发光方块，每行 ${column} 块，其中被苦力怕炸坏 ${broken} 块。还能发光的方块有 ____ 块。`, [`${answer}`, `${row + column - broken}`, `${row * column}`, `${answer + broken}`], `${answer}`, `先看阵列：${row} × ${column} = ${row * column} 块，再减去坏掉的 ${broken} 块，剩 ${answer} 块。`, "只算乘法总数，忘了减坏掉的方块。", `${code}·阵列图算结合`, difficulty));
        break;
      }
      case 3: {
        const a3 = patternBase + patternStep * 3;
        const a4 = patternBase + patternStep * 4;
        questions.push(q(id, "math", "选择", `${code}：矿道箱子里的火把数量按 ${patternBase}、${patternBase + patternStep}、${patternBase + patternStep * 2}、____、____ 排列，后两个数应是？`, [`${a3}、${a4}`, `${a3 + 1}、${a4 + 1}`, `${patternBase * 2}、${patternBase * 3}`, `${patternBase + patternStep * 2}、${a3}`], `${a3}、${a4}`, `相邻两项每次都多 ${patternStep}，所以接着是 ${a3}、${a4}。`, "只看最后一个数，没有找到每次多几。", `${code}·分组规律`, difficulty));
        break;
      }
      case 4: {
        const answer = oreA - used + found;
        questions.push(q(id, "math", "阅读理解", `${code}：薯条背包里有 ${oreA} 个${material}，给村民修盾牌用掉 ${used} 个，又在宝箱里找到 ${found} 个。现在背包里有多少个${material}？`, [`${answer}`, `${oreA + used + found}`, `${oreA - found}`, `${oreA + found}`], `${answer}`, `按故事顺序列式：${oreA} - ${used} + ${found} = ${answer}。`, "看到“找到”就只做加法，漏掉前面“用掉”。", `${code}·两步应用题`, difficulty));
        break;
      }
      case 5: {
        const answer = chestB * 2 + more;
        questions.push(q(id, "math", "选择", `${code}：箱子 B 有 ${chestB} 个钻石，箱子 A 比箱子 B 多 ${more} 个。两个箱子一共有多少个钻石？`, [`${answer}`, `${chestB + more}`, `${chestB * 2}`, `${answer + more}`], `${answer}`, `箱子 A 是 ${chestB} + ${more} = ${chestB + more} 个，两个箱子合起来是 ${chestB + more} + ${chestB} = ${answer} 个。`, "把“A 比 B 多”只算成 A 的数量，没有继续求总数。", `${code}·比较关系总数`, difficulty));
        break;
      }
      case 6: {
        const arriveTotal = startTotal + travel + repair + 20;
        const elapsed = arriveTotal - startTotal;
        questions.push(q(id, "math", "选择", `${code}：薯条 ${clockFromMinutes(startTotal)} 进入${scene}，${clockFromMinutes(arriveTotal)} 打开 Boss 门。中间一共用了多少分钟？`, [`${elapsed} 分钟`, `${elapsed - 20} 分钟`, `${travel + repair} 分钟`, `${elapsed + 10} 分钟`], `${elapsed} 分钟`, `用结束时间减开始时间，跨整点时先算到下一个整点，再加剩下分钟，总共 ${elapsed} 分钟。`, "只看分钟数相减，跨小时的时候算少了。", `${code}·经过时间`, difficulty));
        break;
      }
      case 7: {
        const answer = craftCost * craftCount + reserve;
        questions.push(q(id, "math", "填空", `${code}：合成台提示每个铁傀儡零件需要 ${craftCost} 个铁锭，薯条要做 ${craftCount} 个零件，还要多留 ${reserve} 个备用。至少需要 ____ 个铁锭。`, [`${answer}`, `${craftCost + craftCount + reserve}`, `${craftCost * craftCount}`, `${craftCost * (craftCount + reserve)}`], `${answer}`, `先算 ${craftCount} 个零件要 ${craftCost} × ${craftCount} = ${craftCost * craftCount} 个，再加备用 ${reserve} 个。`, "把备用数量也当成零件数量去乘，或只做加法。", `${code}·乘加混合`, difficulty));
        break;
      }
      case 8: {
        const answer = groups * perGroup + spare;
        questions.push(q(id, "math", "选择", `${code}：薯条把红石火把每 ${perGroup} 个分成一组，已经分好 ${groups} 组，还剩 ${spare} 个散放在箱子里。一共有多少个红石火把？`, [`${answer}`, `${groups + perGroup + spare}`, `${groups * perGroup}`, `${answer + perGroup}`], `${answer}`, `先算整组 ${groups} × ${perGroup} = ${groups * perGroup} 个，再加散放的 ${spare} 个，共 ${answer} 个。`, "只算整组，漏掉剩下的散火把。", `${code}·分组乘加`, difficulty));
        break;
      }
      case 9: {
        const alex = 14 + ((batch + mode) % 10);
        const steve = alex + 3 + ((batch * 2 + mode) % 8);
        const lessThanSteve = 2 + ((batch + mode) % 5);
        const shutiao = steve - lessThanSteve;
        const answer = shutiao;
        questions.push(q(id, "math", "阅读理解", `${code}：Alex 有 ${alex} 块木板，Steve 比 Alex 多 ${steve - alex} 块，薯条比 Steve 少 ${steve - shutiao} 块。薯条有多少块木板？`, [`${answer}`, `${alex + steve}`, `${steve + (steve - shutiao)}`, `${alex + (steve - shutiao)}`], `${answer}`, `先算 Steve：${alex} + ${steve - alex} = ${steve}，再算薯条：${steve} - ${steve - shutiao} = ${answer}。`, "看到“多”和“少”混在一起时，没有分两步算。", `${code}·逻辑关系推理`, difficulty));
        break;
      }
      case 10: {
        const square = 6 + ((batch + mode) % 9);
        const triangle = square + 4 + ((batch * 2 + mode) % 6);
        const answer = square * 2 + triangle;
        questions.push(q(id, "math", "填空", `${code}：矿洞图示中，□ 代表 ${square} 块石砖，△ 代表 ${triangle} 块玻璃。图纸写着 □ + △ + □，一共是 ____ 块材料。`, [`${answer}`, `${square + triangle}`, `${square * triangle}`, `${triangle * 2 + square}`], `${answer}`, `□ 出现 2 次，所以是 ${square} + ${triangle} + ${square} = ${answer}。`, "只把每种图形算一次，漏掉第二个 □。", `${code}·图示表达`, difficulty));
        break;
      }
      default: {
        const answer = shieldTotal - swordDamage * swordHits - arrowDamage;
        questions.push(q(id, "math", "填空", `${code} BOSS 题：最终 Boss 护盾有 ${shieldTotal} 点。薯条用钻石剑攻击 ${swordHits} 次，每次打掉 ${swordDamage} 点，又用弓箭打掉 ${arrowDamage} 点。Boss 还剩 ____ 点护盾。`, [`${answer}`, `${shieldTotal - swordHits - arrowDamage}`, `${swordDamage * swordHits + arrowDamage}`, `${answer + arrowDamage}`], `${answer}`, `先算钻石剑共打掉 ${swordDamage} × ${swordHits} = ${swordDamage * swordHits} 点，再加弓箭 ${arrowDamage} 点，最后用 ${shieldTotal} 减总伤害，剩 ${answer} 点。`, "把攻击次数直接当伤害，或忘记加上弓箭伤害。", `${code}·Boss 乘加减综合`, difficulty));
      }
    }
  }

  return questions;
}

function buildEnglishQuestionBank(): Question[] {
  const places = ["village", "cave", "forest", "mineshaft", "library", "farm", "stronghold", "river"];
  const oddSets = [
    { words: ["pickaxe", "sword", "axe", "village"], answer: "village", reason: "pickaxe, sword and axe are tools or weapons; village is a place." },
    { words: ["zombie", "skeleton", "creeper", "diamond"], answer: "diamond", reason: "zombie, skeleton and creeper are mobs; diamond is an item." },
    { words: ["torch", "lantern", "glowstone", "apple"], answer: "apple", reason: "torch, lantern and glowstone give light; apple is food." },
    { words: ["forest", "cave", "village", "helmet"], answer: "helmet", reason: "forest, cave and village are places; helmet is armour." },
    { words: ["chapter", "paragraph", "sentence", "thunder"], answer: "thunder", reason: "chapter, paragraph and sentence are reading words; thunder is a sound." },
    { words: ["furious", "delighted", "nervous", "lantern"], answer: "lantern", reason: "furious, delighted and nervous are feelings; lantern is a thing." }
  ];
  const pluralSets = [
    { one: "zombie", many: "zombies" },
    { one: "wolf", many: "wolves" },
    { one: "fox", many: "foxes" },
    { one: "torch", many: "torches" },
    { one: "berry", many: "berries" },
    { one: "chest", many: "chests" }
  ];
  const readWriteNouns = [
    { answer: "chest", clue: "keeps emeralds and maps", wrongA: "river", wrongB: "creeper", wrongC: "helmet" },
    { answer: "bridge", clue: "helps him cross the river", wrongA: "hungry", wrongB: "jump", wrongC: "coal" },
    { answer: "torch", clue: "gives light in the dark cave", wrongA: "quiet", wrongB: "swim", wrongC: "wolf" },
    { answer: "compass", clue: "points to the way home", wrongA: "angry", wrongB: "dig", wrongC: "bread" }
  ];
  const readWriteVerbs = [
    { answer: "read", clue: "the map before entering the maze", wrongA: "sand", wrongB: "hungry", wrongC: "lantern" },
    { answer: "fold", clue: "the map after marking the cave", wrongA: "brave", wrongB: "golden", wrongC: "quiet" },
    { answer: "protect", clue: "the baby villagers from the zombie", wrongA: "purple", wrongB: "helmet", wrongC: "under" },
    { answer: "collect", clue: "blue feathers near the forest path", wrongA: "smooth", wrongB: "because", wrongC: "above" }
  ];
  const vocabStories = [
    { word: "relieved", answer: "no longer worried", passage: "Shutiao could not find his diamond sword before the raid. At last, he opened a chest by the well. The sword was there, and Shutiao felt relieved." },
    { word: "cautious", answer: "careful about danger", passage: "A pressure plate was beside the chest. Shutiao was cautious. He looked for redstone before he touched anything." },
    { word: "hidden", answer: "not easy to see", passage: "The door was behind leaves and mossy stones. It was hidden, so Shutiao needed a torch to find it." },
    { word: "enormous", answer: "very large", passage: "The cave spider boss was enormous. It was much bigger than the small spiders near the rails." }
  ];
  const questions: Question[] = [];

  for (let index = 0; index < QUESTION_BANK_TARGET; index += 1) {
    const serial = index + 1;
    const batch = Math.floor(index / QUESTIONS_PER_ROUND);
    const mode = bankModeFor("english", index);
    const difficulty = bankDifficulty(index);
    const id = `english-bank-${serial}`;
    const code = `Village Quest ${serial}`;
    const place = pick(places, batch + mode);
    const odd = pick(oddSets, batch + mode);
    const plural = pick(pluralSets, batch + mode);
    const noun = pick(readWriteNouns, batch + mode);
    const verb = pick(readWriteVerbs, batch + mode);
    const vocab = pick(vocabStories, batch + mode);
    const capSentence = batch % 2 === 0 ? `Shutiao found a diamond in the ${place}.` : `The villager gave Shutiao a map near the ${place}.`;
    const capWrongStart = capSentence.charAt(0).toLowerCase() + capSentence.slice(1);
    const capWrongMiddle = capSentence.replace("Shutiao", "shutiao");
    const capNoPeriod = capSentence.replace(".", "");

    switch (mode) {
      case 0:
        questions.push(q(id, "english", "Odd one out", `${code}: Odd one out: ${odd.words.join(" / ")}`, odd.words, odd.answer, `${odd.reason} Find the shared meaning first, then choose the word that does not belong.`, "只看哪个单词熟，没有先找共同类别。", `${code} · odd one out`, difficulty));
        break;
      case 1:
        questions.push(q(id, "english", "Read and write", `${code}: Shutiao sees one ${plural.one}, but behind the village wall he sees three ____.`, [plural.many, plural.one, `${plural.one}s`, "villages"], plural.many, `three 后面要用复数名词，正确形式是 ${plural.many}。`, "单数和复数没有跟数量 three 对齐。", `${code} · singular and plural`, difficulty));
        break;
      case 2:
        questions.push(q(id, "english", "选择", `${code}: Choose the sentence with correct capital letters and punctuation.`, [capSentence, capWrongStart, capWrongMiddle, capNoPeriod], capSentence, "Sentence beginnings and the name Shutiao need capital letters. A full sentence ends with a period.", "首字母、人名大写和句末标点漏看。", `${code} · capitals`, difficulty));
        break;
      case 3:
        questions.push(q(id, "english", "Read and write", `${code}: Read and write. The villager uses a ____ because it ${noun.clue}.`, [noun.answer, noun.wrongA, noun.wrongB, noun.wrongC], noun.answer, `The clue “${noun.clue}” points to ${noun.answer}. Use context, not guessing.`, "没有根据后半句线索判断名词。", `${code} · noun in context`, difficulty));
        break;
      case 4:
        questions.push(q(id, "english", "Read and write", `${code}: Read and write. Shutiao must ____ ${verb.clue}.`, [verb.answer, verb.wrongA, verb.wrongB, verb.wrongC], verb.answer, `must 后面接动词原形。这里的动作是 ${verb.answer}。`, "没有判断空格需要动词。", `${code} · verb in context`, difficulty));
        break;
      case 5:
        questions.push(q(id, "english", "Read and write", `${code}: The rabbit squeezed ____ the narrow gap under the fence near the ${place}.`, ["through", "because", "shiny", "collect"], "through", "squeezed through means it moved from one side of a small gap to the other side.", "没有注意动词短语和介词搭配。", `${code} · preposition`, difficulty));
        break;
      case 6:
        questions.push(q(id, "english", "判断", `${code}: True or False: Shutiao puts torches on the path because he wants to find the way back.`, ["True", "False"], "True", "The story says the torches helped him return to the village gate, so the sentence is true.", "没有抓住 because 后面的目的。", `${code} · reading true or false`, difficulty, `Shutiao walked from the village into a dark oak forest. He put a torch beside the path every few steps. When the sun went down, the line of torches helped him return to the village gate.`));
        break;
      case 7:
        questions.push(q(id, "english", "Reading", `${code}: Why does the iron golem stand near the farm gate?`, ["To protect the baby villagers", "To mine diamonds", "To drink lava", "To break the map"], "To protect the baby villagers", "The zombie is close to the wheat field and the baby villagers are near the gate, so the golem is protecting them.", "看到 farm gate 就乱猜农场，没有读危险和动作。", `${code} · why question`, difficulty, `Baby villagers are playing near the farm gate. A zombie walks close to the wheat field. The iron golem stands in front of the gate and watches the dark road.`));
        break;
      case 8:
        questions.push(q(id, "english", "Reading", `${code}: What does “${vocab.word}” mean in the story?`, [vocab.answer, "very hungry", "full of paint", "moving quickly"], vocab.answer, `Use the story before and after the word. Here “${vocab.word}” means ${vocab.answer}.`, "孤立背单词，没有结合前后情绪或动作变化。", `${code} · vocabulary inference`, difficulty, vocab.passage));
        break;
      case 9:
        questions.push(q(id, "english", "Reading", `${code}: Which title is best for the story?`, ["The Line of Torches", "A Cake in the Furnace", "The Sleeping Creeper", "A Book Without Words"], "The Line of Torches", "The main event is that torches mark the way and help Shutiao return home.", "只抓一个单词，没有概括全文主要事情。", `${code} · main idea`, difficulty, `Before he entered the forest, Shutiao placed torches beside the path. Later, the forest became dark. The torches made a bright line, and Shutiao followed it back to the village.`));
        break;
      case 10:
        questions.push(q(id, "english", "Reading", `${code}: How many emeralds does Shutiao have after trading?`, [`${12 + (batch % 7)}`, `${8 + (batch % 5)}`, `${20 + (batch % 6)}`, `${6 + (batch % 4)}`], `${12 + (batch % 7)}`, "The detail is stated after the trade. Read the number connected with emeralds, not apples or maps.", "看到多个数字时，没有找和 emeralds 对应的数字。", `${code} · detail reading`, difficulty, `Shutiao gives the librarian ${4 + (batch % 4)} books. The librarian gives him ${12 + (batch % 7)} emeralds and one map. He puts the emeralds in a chest.`));
        break;
      default:
        questions.push(q(id, "english", "Reading", `${code} BOSS: Why does Shutiao feel relieved after opening the chest?`, ["He finds the lost diamond sword", "He loses the village map", "A creeper breaks the farm", "The lantern becomes heavier"], "He finds the lost diamond sword", "He was worried because the sword was missing. When he finds it, he is no longer worried.", "没有根据前后情绪变化推理。", `${code} · boss inference`, difficulty, `Before the raid, Shutiao could not find his diamond sword. He looked under the bed, behind the furnace and inside the barrel. At last, he opened a chest by the well. The sword was there, and he smiled.`));
    }
  }

  return questions;
}

function buildScienceQuestionBank(): Question[] {
  const labScenes = ["红石实验室", "温室农场", "冰雪观察站", "矿物材料台", "磁铁测试屋", "玻璃光影室", "河边水循环站", "活塞机关房"];
  const questions: Question[] = [];

  for (let index = 0; index < QUESTION_BANK_TARGET; index += 1) {
    const serial = index + 1;
    const batch = Math.floor(index / QUESTIONS_PER_ROUND);
    const mode = bankModeFor("science", index);
    const difficulty = bankDifficulty(index);
    const scene = pick(labScenes, batch + mode);
    const id = `science-bank-${serial}`;
    const code = `实验记录 ${serial}`;
    const minutes = 2 + ((batch + mode) % 6);
    const drops = 4 + ((batch * 2 + mode) % 7);

    switch (mode) {
      case 0:
        questions.push(q(id, "science", "选择", `${code}：薯条把冰块放在${scene}的熔炉旁，冰受热变成水，这种变化叫？`, ["融化", "燃烧", "发光", "生长"], "融化", "冰从固体变成液体水，叫融化。", "把物态变化和燃烧、发光混在一起。", `${code}·物态变化`, difficulty));
        break;
      case 1:
        questions.push(q(id, "science", "填空", `${code}：比较海绵方块和羊毛方块谁更吸水时，每次滴水量应该 ____。`, ["相同", "随便", "越多越好", "只滴在海绵上"], "相同", "公平实验要控制变量，只改变被比较的材料。", "没有控制每次滴水量。", `${code}·公平实验`, difficulty));
        break;
      case 2:
        questions.push(q(id, "science", "选择", `${code}：${scene}里的小麦要长高，通常最需要哪组条件？`, ["阳光、水、空气", "钻石剑、岩浆、箱子", "红石粉、玻璃、地图", "苦力怕、骷髅、蜘蛛"], "阳光、水、空气", "植物生长通常需要阳光、水、空气和合适温度。", "把 Minecraft 道具或怪物当成植物需要的条件。", `${code}·植物生长`, difficulty));
        break;
      case 3:
        questions.push(q(id, "science", "选择", `${code}：薯条摸到铁块比木板更快变热，说明哪种材料通常更容易导热？`, ["铁块", "木板", "羊毛", "纸地图"], "铁块", "金属导热通常比木头、纸、羊毛快。", "只看方块硬不硬，没有看导热特性。", `${code}·材料导热`, difficulty));
        break;
      case 4:
        questions.push(q(id, "science", "判断", `${code}：磁铁能吸起铁锭，所以它也一定能吸起所有金锭、木板和玻璃。`, ["正确", "错误"], "错误", "磁铁主要吸引铁、镍等材料，不是所有材料。", "把“能吸铁”扩大成“能吸所有东西”。", `${code}·磁铁性质`, difficulty));
        break;
      case 5:
        questions.push(q(id, "science", "选择", `${code}：薯条把火把从盔甲架左边移到右边，影子的方向也变了。影子方向主要和什么有关？`, ["光的位置", "箱子库存", "书架高度", "怪物名字"], "光的位置", "影子方向会随着光源位置改变。", "没有把影子变化和火把位置联系起来。", `${code}·光和影`, difficulty));
        break;
      case 6:
        questions.push(q(id, "science", "阅读理解", `${code}：为什么 A 杯里的冰块更快变小？`, ["A 杯水更热", "A 杯像钻石一样亮", "冰块害怕史莱姆", "B 杯离箱子更近"], "A 杯水更热", "温度越高，冰通常融化得越快。结论要对应证据。", "用想象代替实验里的证据。", `${code}·证据推理`, difficulty, `薯条把同样大小的冰块放入 A、B 两个玻璃杯。A 杯是温水，B 杯是冷水。${minutes} 分钟后，A 杯里的冰明显小了很多。`));
        break;
      case 7:
        questions.push(q(id, "science", "判断", `${code}：观察记录“红石灯第 ${drops} 次拉下拉杆后亮了”比“我觉得它很厉害”更科学。`, ["正确", "错误"], "正确", "科学观察要记录真实看到的现象、次数和变化。", "把感受当成观察结果。", `${code}·观察记录`, difficulty));
        break;
      case 8:
        questions.push(q(id, "science", "选择", `${code}：玻璃瓶外面出现小水珠，更可能是水蒸气遇冷后发生了什么？`, ["凝结", "燃烧", "磁化", "发芽"], "凝结", "水蒸气遇冷变成小水珠叫凝结。", "把水的变化和其他科学现象混淆。", `${code}·凝结`, difficulty));
        break;
      case 9:
        questions.push(q(id, "science", "选择", `${code}：红石灯不亮，薯条发现拉杆没有连到红石线。最合理的改法是？`, ["把拉杆、红石线和红石灯连成通路", "给红石灯喂小麦", "把地图放进熔炉", "让骷髅站在灯上"], "把拉杆、红石线和红石灯连成通路", "简单电路或红石机关要形成连通路径，信号才能传到灯。", "没有找信号从哪里断开。", `${code}·红石通路`, difficulty));
        break;
      case 10:
        questions.push(q(id, "science", "选择", `${code}：下面哪组都是不会生长的 Minecraft 物体？`, ["铁锭、玻璃、石砖", "小麦、树苗、蘑菇", "狼、狐狸、村民", "南瓜苗、甜浆果、树苗"], "铁锭、玻璃、石砖", "铁锭、玻璃、石砖是物体或材料，不会像植物或动物那样生长。", "没有区分生物、植物和材料。", `${code}·分类`, difficulty));
        break;
      default:
        questions.push(q(id, "science", "阅读理解", `${code} BOSS 题：下面哪个更像科学结论？`, ["因为温水温度更高，所以冰化得更快。", "A 杯比较像金苹果。", "冰块想逃出实验室。", "我喜欢亮的红石灯。"], "因为温水温度更高，所以冰化得更快。", "科学结论要说清证据和原因，不能只写喜好或想象。", "用喜好或想象代替证据。", `${code}·Boss 证据表达`, difficulty, `在${scene}，薯条把同样大小的冰块分别放进温水和冷水。过了 ${minutes} 分钟，温水杯里的冰小得更明显。`));
    }
  }

  return questions;
}

function rewardForQuestion(slot: number): QuestionReward {
  if (slot === QUESTIONS_PER_ROUND) return { points: 20, minutes: 15, label: "金色大宝箱", tone: "gold" };
  if (slot % 3 === 0) return { points: 6, minutes: 5, label: "铁宝箱", tone: "rare" };
  return { points: 3, minutes: 0, label: "木宝箱", tone: "normal" };
}

function getQuestionEncounter(subject: SubjectKey, round: number, slot: number): MonsterEncounter {
  const subjectOffset = subjectOrder.indexOf(subject) * 2;
  const start = (clampRound(round) - 1 + subjectOffset) % monsterEncounters.length;
  return monsterEncounters[(start + slot - 1) % monsterEncounters.length];
}

function fmtTime(hour: number, minute: number) {
  const total = hour * 60 + minute;
  const normalizedHour = Math.floor(total / 60);
  const normalizedMinute = ((total % 60) + 60) % 60;
  const safeHour = ((normalizedHour - 1) % 12) + 1;
  return `${safeHour}:${String(normalizedMinute).padStart(2, "0")}`;
}

function buildQuestion(subject: SubjectKey, round: number, slot: number): Question {
  const n = round + slot;
  const difficulty = (slot <= 4 ? 1 : slot <= 7 ? 2 : 3) as Question["difficulty"];
  const id = `${subject}-round-${round}-q-${slot}`;
  if (subject === "math") {
    const mineScenes = ["深板岩矿井", "红石轨道站", "青金石大厅", "废弃矿道", "钻石闸门"];
    const mineScene = mineScenes[round % mineScenes.length];
    const startHour = 7 + (round % 3);
    const startMinute = [5, 10, 15, 20, 25, 35][(round + slot) % 6];
    const rideMinutes = 18 + ((round * 3 + slot) % 18);
    const repairMinutes = 12 + ((round + slot * 4) % 16);
    const endTotal = startHour * 60 + startMinute + rideMinutes + repairMinutes;
    const endTime = fmtTime(Math.floor(endTotal / 60), endTotal % 60);
    const closeHour = 10 + (round % 2);
    const closeMinute = [0, 10, 20, 30, 40, 50][(round + slot) % 6];
    const travelMinutes = rideMinutes + repairMinutes;
    const latestStart = fmtTime(Math.floor((closeHour * 60 + closeMinute - travelMinutes) / 60), (closeHour * 60 + closeMinute - travelMinutes) % 60);
    const row = 4 + (round % 5);
    const column = 4 + (slot % 5);
    const broken = 2 + ((round + slot) % 4);
    const workingBlocks = row * column - broken;
    const patternBase = 3 + (round % 4);
    const patternStep = 2 + (slot % 3);
    const patternNextA = patternBase + patternStep * 3;
    const patternNextB = patternBase + patternStep * 4;
    const oreA = 28 + ((round * 5 + slot) % 26);
    const oreB = 14 + ((round * 7 + slot * 2) % 18);
    const craftCost = 6 + (slot % 4);
    const craftCount = 3 + (round % 5);
    const extraBlocks = 8 + ((round + slot) % 9);
    const spareRails = Math.min(extraBlocks, column * 2 - 1);
    const chestB = 18 + ((round * 2 + slot) % 15);
    const chestAMore = 7 + ((round + slot) % 9);
    const totalDiamonds = chestB * 2 + chestAMore;
    const startTotal = (8 + (round % 2)) * 60 + startMinute;
    const arriveTotal = startTotal + rideMinutes + repairMinutes + 20;
    const elapsed = arriveTotal - startTotal;
    const shieldTotal = 115 + ((round * 4 + slot) % 35);
    const swordDamage = 7 + (round % 5);
    const swordHits = 4 + (slot % 4);
    const arrowDamage = 9 + ((round + slot) % 8);
    const shieldLeft = shieldTotal - swordDamage * swordHits - arrowDamage;
    const mathQuestions: Question[] = [
      q(id, subject, "选择", `第 ${round} 轮${mineScene}：薯条 ${fmtTime(startHour, startMinute)} 坐矿车出发，路上行驶 ${rideMinutes} 分钟，又修红石轨道 ${repairMinutes} 分钟才到钻石闸门。到达时是几点？`, [endTime, fmtTime(Math.floor((endTotal + 10) / 60), (endTotal + 10) % 60), fmtTime(startHour, startMinute), fmtTime(Math.floor((endTotal - repairMinutes) / 60), (endTotal - repairMinutes) % 60)], endTime, `这是两段经过时间，先算 ${rideMinutes} + ${repairMinutes} = ${travelMinutes} 分钟，再用开始时间加 ${travelMinutes} 分钟，得到 ${endTime}。`, "只加了第一段路程，或跨过整点时没有进 1 小时。", `第 ${round} 轮两段时间计算`, difficulty),
      q(id, subject, "填空", `${mineScene}墙面有 ${row} 行发光方块，每行 ${column} 块，其中被苦力怕炸坏 ${broken} 块。还能发光的方块有 ____ 块。`, [`${workingBlocks}`, `${row + column - broken}`, `${row * column}`, `${workingBlocks + broken}`], `${workingBlocks}`, `先看图示阵列：${row} × ${column} = ${row * column} 块，再减去坏掉的 ${broken} 块，剩 ${workingBlocks} 块。`, "只算了乘法总数，忘记减掉坏掉的方块。", "阵列图算结合", difficulty),
      q(id, subject, "选择", `分组规律题：矿道箱子里的火把数量按 ${patternBase}、${patternBase + patternStep}、${patternBase + patternStep * 2}、____、____ 排列，后两个数应是？`, [`${patternNextA}、${patternNextB}`, `${patternNextA + 1}、${patternNextB + 1}`, `${patternBase * 2}、${patternBase * 3}`, `${patternBase + patternStep * 2}、${patternNextA}`], `${patternNextA}、${patternNextB}`, `相邻两项每次都多 ${patternStep}，所以接着是 ${patternNextA}、${patternNextB}。`, "只看最后一个数，没有找到“每次多几”的规律。", "递增分组规律", difficulty),
      q(id, subject, "阅读理解", `薯条背包里有 ${oreA} 个铁锭，给村民修盾牌用掉 ${craftCost} 个，又在宝箱里找到 ${oreB} 个。现在背包里有多少个铁锭？`, [`${oreA - craftCost + oreB}`, `${oreA + craftCost + oreB}`, `${oreA - oreB}`, `${oreA + oreB}`], `${oreA - craftCost + oreB}`, `按故事顺序列式：先用掉 ${craftCost} 个，再找到 ${oreB} 个，所以是 ${oreA} - ${craftCost} + ${oreB} = ${oreA - craftCost + oreB}。`, "看到“找到”就只做加法，漏掉前面“用掉”。", "两步应用题", difficulty),
      q(id, subject, "判断", `箱子 B 有 ${chestB} 个钻石，箱子 A 比箱子 B 多 ${chestAMore} 个。两个箱子一共有 ${totalDiamonds} 个钻石。`, ["正确", "错误"], "正确", `箱子 A 是 ${chestB} + ${chestAMore} = ${chestB + chestAMore} 个，两个箱子合起来是 ${chestB + chestAMore} + ${chestB} = ${totalDiamonds} 个。`, "把“A 比 B 多”只算成 A 的数量，没有继续求两个箱子的总数。", "比较关系与总数", difficulty),
      q(id, subject, "选择", `薯条 ${fmtTime(Math.floor(startTotal / 60), startTotal % 60)} 进入矿道，${fmtTime(Math.floor(arriveTotal / 60), arriveTotal % 60)} 打开 Boss 门。中间一共用了多少分钟？`, [`${elapsed} 分钟`, `${elapsed - 20} 分钟`, `${travelMinutes} 分钟`, `${elapsed + 10} 分钟`], `${elapsed} 分钟`, `用结束时间减开始时间，跨整点时先算到下一个整点，再加剩下分钟，总共 ${elapsed} 分钟。`, "只看分钟数相减，跨小时的时候算少了。", "经过时间计算", difficulty),
      q(id, subject, "填空", `合成台提示：每个铁傀儡零件需要 ${craftCost} 个铁锭，薯条要做 ${craftCount} 个零件，还要多留 ${extraBlocks} 个备用。至少需要 ____ 个铁锭。`, [`${craftCost * craftCount + extraBlocks}`, `${craftCost + craftCount + extraBlocks}`, `${craftCost * craftCount}`, `${craftCost * (craftCount + extraBlocks)}`], `${craftCost * craftCount + extraBlocks}`, `先算 ${craftCount} 个零件要 ${craftCost} × ${craftCount} = ${craftCost * craftCount} 个，再加备用 ${extraBlocks} 个。`, "把备用数量也当成零件数量去乘，或只做加法。", "乘加混合应用", difficulty),
      q(id, subject, "阅读理解", `矿洞告示说：一条轨道需要 ${column} 块铁轨，薯条已经铺了 ${row} 条完整轨道，又多铺了 ${spareRails} 块散轨。若要一共达到 ${row + 2} 条完整轨道，还差多少块铁轨？`, [`${column * 2 - spareRails}`, `${column * (row + 2)}`, `${column * row + spareRails}`, `${column + spareRails}`], `${column * 2 - spareRails}`, `目标比现在多 2 条完整轨道，需要 ${column} × 2 = ${column * 2} 块；已经有散轨 ${spareRails} 块，所以还差 ${column * 2 - spareRails} 块。`, "直接算全部目标数量，没有减去已经铺好的轨道和散轨。", "目标差额推理", difficulty),
      q(id, subject, "填空", `最终 Boss 护盾有 ${shieldTotal} 点。薯条用钻石剑攻击 ${swordHits} 次，每次打掉 ${swordDamage} 点，又用弓箭打掉 ${arrowDamage} 点。Boss 还剩 ____ 点护盾。`, [`${shieldLeft}`, `${shieldTotal - swordHits - arrowDamage}`, `${swordDamage * swordHits + arrowDamage}`, `${shieldLeft + arrowDamage}`], `${shieldLeft}`, `先算钻石剑共打掉 ${swordDamage} × ${swordHits} = ${swordDamage * swordHits} 点，再加弓箭 ${arrowDamage} 点，最后用 ${shieldTotal} 减去总伤害，剩 ${shieldLeft} 点。`, "把攻击次数直接当伤害，或忘记加上弓箭伤害。", "Boss 战乘加减综合", difficulty)
    ];
    return mathQuestions[slot - 1];
  }

  if (subject === "english") {
    const oddSets = [
      { words: ["pickaxe", "sword", "axe", "village"], answer: "village", reason: "pickaxe、sword、axe are tools or weapons; village is a place." },
      { words: ["zombie", "skeleton", "creeper", "diamond"], answer: "diamond", reason: "zombie、skeleton、creeper are mobs; diamond is an item." },
      { words: ["torch", "lantern", "glowstone", "apple"], answer: "apple", reason: "torch、lantern、glowstone give light; apple is food." },
      { words: ["forest", "cave", "village", "helmet"], answer: "helmet", reason: "forest、cave、village are places; helmet is armour." }
    ];
    const odd = oddSets[round % oddSets.length];
    const pluralMob = round % 2 ? "creepers" : "wolves";
    const capSentence = round % 2 ? "Shutiao found a diamond in the cave." : "The villager gave Shutiao a map.";
    const capWrongStart = capSentence.charAt(0).toLowerCase() + capSentence.slice(1);
    const capWrongMiddle = capSentence.includes("diamond") ? capSentence.replace("diamond", "Diamond") : capSentence.replace("villager", "Villager");
    const capNoPeriod = capSentence.replace(".", "");
    const englishQuestions: Question[] = [
      q(id, subject, "Odd one out", `Round ${round} village gate: Odd one out: ${odd.words.join(" / ")}`, odd.words, odd.answer, `${odd.reason} 先找 Minecraft 词汇的共同类别，再选不同类。`, "只看认识哪个单词，没有先做词义分类。", `Round ${round} odd one out`, difficulty),
      q(id, subject, "Read and write", `Read and write: Shutiao sees one zombie, but behind the village wall he sees three ____.`, [pluralMob, "zombie", "villages", "diamond"], pluralMob, `three 后面要用复数名词。${pluralMob} 是 Minecraft 生物的复数形式。`, "单数和复数没有跟数量 three 对齐。", "Singular and plural nouns", difficulty),
      q(id, subject, "选择", "Choose the sentence with correct capital letters.", [capSentence, capWrongStart, capWrongMiddle, capNoPeriod], capSentence, "句首、人名 Shutiao 都要大写，句末要有句号。", "首字母大小写和句末标点漏看。", "Capital letters", difficulty),
      q(id, subject, "Read and write", "Read and write: The villager keeps emeralds and maps in the ____ near the crafting table.", ["chest", "river", "creeper", "helmet"], "chest", "emeralds and maps are items, so the best Minecraft container is chest.", "没有根据 keeps 和物品推断容器。", "Vocabulary in context", difficulty),
      q(id, subject, "判断", "True or False: In the story, Shutiao puts torches on the path because he wants to find the way back.", ["True", "False"], "True", "短文说他在路上放火把，太阳下山后按火把回到村庄，所以这句话正确。", "没有抓住 because 后面的目的。", "Reading T/F", difficulty, "Shutiao walked from the village into a dark oak forest. He put a torch beside the path every few steps. When the sun went down, the line of torches helped him return to the village gate."),
      q(id, subject, "Reading", "Why does the iron golem stand near the farm gate?", ["To protect the baby villagers", "To mine diamonds", "To drink lava", "To break the map"], "To protect the baby villagers", "短文里 baby villagers are playing near the gate，golem stands there while a zombie walks close，所以目的是保护村民。", "看到 farm gate 就猜农场，没有读动作和危险。", "Reading comprehension", difficulty, "Baby villagers are playing near the farm gate. A zombie walks close to the wheat field. The iron golem stands in front of the gate and watches the dark road."),
      q(id, subject, "Odd one out", "Odd one out: helmet / chestplate / leggings / bookshelf", ["helmet", "chestplate", "leggings", "bookshelf"], "bookshelf", "helmet、chestplate、leggings are armour; bookshelf is a block in the library.", "没有识别装备类词汇。", "Minecraft vocabulary grouping", difficulty),
      q(id, subject, "Read and write", "Read and write: Shutiao must ____ the map before he enters the maze under the village.", ["read", "sand", "hungry", "lantern"], "read", "must 后面接动词原形；read the map 表示读地图。", "没有判断空格需要动词。", "Read and write verb", difficulty),
      q(id, subject, "Reading", "BOSS question: What does “relieved” mean after Shutiao finds the lost diamond sword?", ["no longer worried", "full of lava", "very noisy", "made of stone"], "no longer worried", "Shutiao lost the diamond sword first, then found it in the chest and smiled. relieved 表示松了一口气、不再担心。", "孤立背词，没有结合前后情绪变化。", "myON style inference", difficulty, "Shutiao could not find his diamond sword before the raid. He looked under the bed, behind the furnace and inside the barrel. At last, he opened a chest by the well. The sword was there, and Shutiao felt relieved.")
    ];
    return englishQuestions[slot - 1];
  }

  if (subject === "science") {
    const scienceQuestions: Question[] = [
      q(id, subject, "选择", `第 ${round} 轮实验室入口：薯条把冰块放进熔炉旁的玻璃杯，冰受热变成水，这叫？`, ["融化", "燃烧", "沉淀", "发光"], "融化", "固体冰受热变成液体水叫融化。", "把物态变化和燃烧混在一起。", `第 ${round} 轮专属物态变化`, difficulty),
      q(id, subject, "判断", "薯条做红石实验记录时，应该写“红石灯第 3 次拉下拉杆后亮了”，而不是写“我觉得它很厉害”。", ["正确", "错误"], "正确", "科学观察要记录真实看到的现象、次数和变化。", "把感受当成观察记录。", "科学观察", difficulty),
      q(id, subject, "填空", "实验室温室里的小麦要长高，通常需要阳光、空气和 ____。", ["水", "钻石剑", "末影珍珠", "岩浆桶"], "水", "植物生长需要水分。Minecraft 场景里也要分清道具和生长条件。", "把游戏道具误当成植物生长条件。", "植物生长条件", difficulty),
      q(id, subject, "选择", "薯条摸到铁块比木板更快变热，说明下面哪种材料通常更容易导热？", ["铁块", "木板", "羊毛", "纸地图"], "铁块", "金属导热通常比木头、纸、羊毛快。", "只看方块硬不硬，没有看导热特性。", "材料特性", difficulty),
      q(id, subject, "阅读理解", "为什么 A 杯里的冰块更快变小？", ["A 杯水更热", "A 杯像钻石一样亮", "冰块害怕史莱姆", "B 杯离箱子更近"], "A 杯水更热", "温度越高，冰融化通常越快。结论要对应证据。", "用想象代替实验证据。", "证据推理", difficulty, "薯条把同样大小的冰块放入 A、B 两个玻璃杯。A 杯是温水，B 杯是冷水。3 分钟后，A 杯里的冰明显小了很多。"),
      q(id, subject, "判断", "实验室磁铁能吸起铁锭，所以它也一定能吸起所有金锭、木板和玻璃。", ["正确", "错误"], "错误", "磁铁主要吸引铁、镍等材料，不是所有材料。", "把“能吸铁”扩大成“能吸所有东西”。", "磁铁性质", difficulty),
      q(id, subject, "选择", "薯条把火把从左边移到右边，盔甲架影子的方向也变了。影子方向主要和什么有关？", ["光的位置", "箱子库存", "书架高度", "怪物名字"], "光的位置", "影子方向和光源位置有关。", "没有把影子变化和火把位置联系起来。", "光和影", difficulty),
      q(id, subject, "填空", "比较海绵方块和羊毛方块谁更吸水时，每次滴水量应该 ____。", ["相同", "随便", "越多越好", "只滴在海绵上"], "相同", "公平实验要控制变量，只改变被比较的材料。", "没有控制每次滴水量。", "公平实验", difficulty),
      q(id, subject, "选择", "BOSS 题：红石女巫问，下面哪个更像科学结论？", ["因为温水温度更高，所以冰化得更快。", "A 杯比较像金苹果。", "冰块想逃出实验室。", "我喜欢亮的红石灯。"], "因为温水温度更高，所以冰化得更快。", "科学结论要说清证据和原因。", "用喜好或想象代替证据。", "Boss 战证据表达", difficulty)
    ];
    return scienceQuestions[slot - 1];
  }

  const forestScenes = ["云杉森林遗迹", "丛林神庙外墙", "河谷木桥", "古树图书馆", "迷雾竹林"];
  const forestScene = forestScenes[round % forestScenes.length];
  const pinyinSets = [
    { pinyin: "xun luo", word: "巡逻", wrongA: "驯鹿", wrongB: "顺路", sentence: "铁傀儡举着火把在村庄外" },
    { pinyin: "bao zang", word: "宝藏", wrongA: "包装", wrongB: "暴躁", sentence: "薯条在藤蔓后发现一张" },
    { pinyin: "jing ti", word: "警惕", wrongA: "静替", wrongB: "晶体", sentence: "听见苦力怕的声音，薯条马上保持" },
    { pinyin: "zong ji", word: "踪迹", wrongA: "总计", wrongB: "足迹", sentence: "雪地上留下了末影人的" }
  ];
  const pinyinSet = pinyinSets[round % pinyinSets.length];
  const wordPinyinSets = [
    { word: "藏", phrase: "藏宝图", answer: "cang2", wrongA: "zang4", wrongB: "chang2", note: "这里表示“隐藏、收藏”，读 cang2。" },
    { word: "炸", phrase: "炸开的石门", answer: "zha4", wrongA: "za2", wrongB: "cha4", note: "“爆炸、炸开”的“炸”读 zha4。" },
    { word: "结", phrase: "结实的木桥", answer: "jie1", wrongA: "jie2", wrongB: "ji1", note: "“结实”表示牢固，读 jie1 shi。" },
    { word: "只", phrase: "一只狼", answer: "zhi1", wrongA: "zhi3", wrongB: "zi1", note: "表示动物数量“一只”时读 zhi1。" }
  ];
  const wordPinyin = wordPinyinSets[(round + 1) % wordPinyinSets.length];
  const contextWords = [
    { word: "谨慎", answer: "小心认真", wrongA: "速度很快", wrongB: "声音很大", passage: "薯条走到黑森林入口，没有马上打开宝箱。他先绕着宝箱看了一圈，又用火把照了照地面，确认没有压力板才伸手。", clue: "先观察、确认没有压力板，说明做事小心认真。" },
    { word: "踪迹", answer: "留下来的痕迹", wrongA: "新的武器", wrongB: "很大的声音", passage: "雪地上有一串细细的脚印，旁边还有掉落的紫色粒子。薯条顺着这些踪迹，找到了末影人走过的小路。", clue: "脚印和粒子是能帮助寻找路线的痕迹。" },
    { word: "隐蔽", answer: "不容易被发现", wrongA: "非常热闹", wrongB: "特别明亮", passage: "古树根后面有一道小门，被藤蔓和苔藓挡住。薯条举着火把找了好久，才发现这条隐蔽的小路。", clue: "被藤蔓挡住、找了好久才发现，说明不容易被发现。" },
    { word: "迟疑", answer: "拿不定主意", wrongA: "立刻行动", wrongB: "开心大笑", passage: "女巫丢下两瓶药水，一瓶发绿光，一瓶冒紫烟。薯条站在合成台前迟疑了一会儿，才决定先读药水标签。", clue: "他没有马上选，而是停了一会儿，说明拿不定主意。" }
  ];
  const contextWord = contextWords[(round + 2) % contextWords.length];
  const chineseQuestions: Question[] = [
    q(id, subject, "填空", `第 ${round} 轮${forestScene}：读短文，看拼音写词语。${pinyinSet.sentence}（${pinyinSet.pinyin}），薯条要根据上下文选出正确词语。`, [pinyinSet.word, pinyinSet.wrongA, pinyinSet.wrongB, "矿洞"], pinyinSet.word, `${pinyinSet.pinyin} 应写作“${pinyinSet.word}”。先读完整句，再判断词语意思，不能只看拼音相近。`, "把拼音相近、字形相近的词混在一起。", `第 ${round} 轮拼音结合语境`, difficulty),
    q(id, subject, "选择", `看字选拼音：句子“薯条在${forestScene}找到${wordPinyin.phrase}”中，“${wordPinyin.word}”的读音正确的是？`, [wordPinyin.answer, wordPinyin.wrongA, wordPinyin.wrongB, "zuan4"], wordPinyin.answer, wordPinyin.note, "没有结合词语意思判断多音字读音。", "多音字读音", difficulty),
    q(id, subject, "阅读理解", `第 ${round} 轮${forestScene}短文中，“${contextWord.word}”最接近下面哪个意思？`, [contextWord.answer, contextWord.wrongA, contextWord.wrongB, "颜色很深"], contextWord.answer, contextWord.clue, "孤立解释词语，没有根据前后文动作和结果推断。", "根据上下文理解词意", difficulty, contextWord.passage),
    q(id, subject, "选择", `第 ${round} 轮事件排序：①薯条把战利品放进箱子 ②苦力怕靠近${forestScene}木桥 ③他插上“危险”木牌 ④他先用盾牌挡住爆炸。正确顺序是？`, ["②④①③", "②①④③", "④②③①", "①②④③"], "②④①③", "先出现危险，再处理危险，然后整理战利品，最后插木牌提醒别人。排序题要抓事情发展的先后。", "只看某个熟悉词语，没有按故事顺序排。", "句子排序", difficulty),
    q(id, subject, "选择", `第 ${round} 轮哪一句把薯条在${forestScene}的动作写得最具体？`, ["薯条举起发光的火把，沿着苔石台阶慢慢走进神庙。", "薯条走。", "那里很好玩。", "怪物很多很多很多。"], "薯条举起发光的火把，沿着苔石台阶慢慢走进神庙。", "具体句要写清人物、动作、地点和样子，让读者能想象画面。", "句子只写一两个词，信息不完整。", "把句子写具体", difficulty),
    q(id, subject, "填空", `第 ${round} 轮选择“的、地、得”：薯条悄悄____靠近${forestScene}宝箱，闪亮____钻石剑被他握____很紧。`, ["地、的、得", "的、地、得", "得、的、地", "地、得、的"], "地、的、得", "“悄悄地”修饰动作“靠近”；“闪亮的”修饰名词“钻石剑”；“握得很紧”补充动作结果。", "没有看后面跟的是动作、名词，还是动作结果。", "的地得综合", difficulty),
    q(id, subject, "阅读理解", `第 ${round} 轮根据短文，薯条为什么没有立刻打开${forestScene}的箱子？`, ["他发现箱子旁边有压力板，担心有陷阱", "他不喜欢绿宝石", "他想先睡觉", "他要把箱子送给僵尸"], "他发现箱子旁边有压力板，担心有陷阱", "短文里写到压力板和观察红石线，这些都是陷阱线索，所以他先停下来。", "看到“宝箱”就猜打开，没有抓住危险线索。", "原因推断", difficulty, `薯条在${forestScene}发现一个宝箱。箱子旁边有一块压力板，地面缝里还露出红石线。他没有立刻伸手，而是先绕到石柱后面观察。`),
    q(id, subject, "判断", `第 ${round} 轮句子“月光落在${forestScene}的钻石剑上，像给剑刃铺了一层银霜。”这里的“像”是在打比方。`, ["正确", "错误"], "正确", "把月光照在剑刃上的样子比作银霜，是比喻，能让画面更生动。", "看到“像”时没有判断前后两个事物是否在打比方。", "修辞判断", difficulty),
    q(id, subject, "阅读理解", `第 ${round} 轮 BOSS 题：结合短文，薯条最后为什么判断${forestScene}古树后面有秘密通道？`, ["藤蔓后有风声，地上还有被踩弯的草", "女巫告诉他答案", "箱子自己打开了", "他看见天空变蓝"], "藤蔓后有风声，地上还有被踩弯的草", "风声和被踩弯的草都是线索，说明藤蔓后面可能有人走过、有空间，所以能推断有秘密通道。", "没有把多个线索合起来推理，只看单个词。", "Boss 战线索推理", difficulty, `古树守卫挡在${forestScene}深处。薯条发现一片藤蔓轻轻晃动，藤蔓后传来细小的风声。地上的草被踩弯，旁边还有一小块新鲜泥土。他没有乱砍树叶，而是用火把照亮藤蔓底部。`)
  ];
  return chineseQuestions[slot - 1];
}

function App() {
  const [screen, setScreen] = useState<ScreenKey>("world");
  const [activeSubject, setActiveSubject] = useState<SubjectKey>("english");
  const [quizRunId, setQuizRunId] = useState(0);
  const [settings, setSettings] = useLocalStorage("shutiao-world-settings-v6", defaultSettings);
  const [ledger, setLedger] = useLocalStorage<LedgerEntry[]>("shutiao-world-ledger-v6", initialLedger);
  const [coupons, setCoupons] = useLocalStorage<TimeCoupon[]>("shutiao-world-coupons-v6", initialCoupons);
  const [redemptions, setRedemptions] = useLocalStorage<Redemption[]>("shutiao-world-redemptions-v6", []);
  const [mistakes, setMistakes] = useLocalStorage<MistakeBookItem[]>("shutiao-world-mistakes-v6", []);
  const [stats, setStats] = useLocalStorage<LearningStats>("shutiao-world-stats-v6", defaultStats);
  const [quizProgress, setQuizProgress] = useLocalStorage<QuizProgressMap>("shutiao-world-quiz-progress-v2", {});
  const [parentUnlocked, setParentUnlocked] = useState(false);

  const points = ledger.reduce((sum, entry) => sum + entry.points, 0);
  const timeBalance = Math.max(0, coupons.filter((coupon) => coupon.status !== "rejected").reduce((sum, coupon) => sum + coupon.minutes, 0));
  const completedRounds = getCompletedRounds(stats);
  const subjectProgress = subjectOrder.reduce((acc, subject) => {
    acc[subject] = Math.min(100, Math.round((completedRounds[subject] / MAX_ROUNDS) * 100));
    return acc;
  }, {} as Record<SubjectKey, number>);
  const activeRound = Math.min(MAX_ROUNDS, completedRounds[activeSubject] + 1);
  const activeQuizProgress = quizProgress[quizProgressKey(activeSubject, activeRound)];

  const startQuiz = (subject = activeSubject) => {
    setParentUnlocked(false);
    setActiveSubject(subject);
    setQuizRunId((current) => current + 1);
    setScreen("quiz");
  };

  const navigate = (next: ScreenKey) => {
    if (next === "quiz") {
      startQuiz();
      return;
    }
    if (next === "parent") {
      setParentUnlocked(false);
      setScreen("parent");
      return;
    }
    setParentUnlocked(false);
    setScreen(next);
  };

  const saveQuizProgress = (progress: QuizProgress) => {
    setQuizProgress((current) => ({
      ...current,
      [quizProgressKey(progress.subject, progress.round)]: progress
    }));
  };

  const clearQuizProgress = (subject: SubjectKey, round: number) => {
    setQuizProgress((current) => {
      const key = quizProgressKey(subject, round);
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const addLedger = (label: string, amount: number) => {
    if (!amount) return;
    setLedger((current) => {
      if (amount <= 0) {
        return [{ id: nowId("ledger"), label, points: amount, createdAt: new Date().toISOString() }, ...current];
      }
      const today = new Date().toDateString();
      const earnedToday = current
        .filter((entry) => entry.points > 0 && new Date(entry.createdAt).toDateString() === today)
        .reduce((sum, entry) => sum + entry.points, 0);
      const granted = Math.min(amount, Math.max(0, settings.dailyPointCap - earnedToday));
      if (!granted) return current;
      return [
        {
          id: nowId("ledger"),
          label: granted < amount ? `${label}（已触达每日积分上限）` : label,
          points: granted,
          createdAt: new Date().toISOString()
        },
        ...current
      ];
    });
  };

  const addCoupon = (label: string, minutes: number) => {
    if (!minutes) return;
    setCoupons((current) => [
      { id: nowId("coupon"), label, minutes, status: "pending", createdAt: new Date().toISOString() },
      ...current
    ]);
  };

  const grantQuestionReward = (subject: SubjectKey, round: number, question: Question, slot: number, reward: QuestionReward) => {
    const rewardLabel = `${subjects[subject].name}第 ${round} 轮第 ${slot} 题宝箱：${question.knowledgePoint}`;
    addLedger(rewardLabel, reward.points);
    addCoupon(rewardLabel, reward.minutes);
  };

  const addMistake = (question: Question, wrongAnswer: string) => {
    setMistakes((current) => {
      const existing = current.find((item) => item.question.id === question.id);
      if (existing) {
        return current.map((item) =>
          item.id === existing.id
            ? { ...item, wrongAnswer, errorCount: item.errorCount + 1, masteredStreak: 0, status: "focus", lastWrongAt: new Date().toISOString() }
            : item
        );
      }
      return [
        { id: nowId("mistake"), question, wrongAnswer, errorCount: 1, masteredStreak: 0, status: "focus", lastWrongAt: new Date().toISOString() },
        ...current
      ];
    });
  };

  const completeMistakes = () => {
    if (stats.completed.mistakes) return;
    setStats((current) => ({
      ...current,
      todayMinutes: Math.min(settings.dailyMinutes, current.todayMinutes + 12),
      completed: { ...current.completed, mistakes: true }
    }));
    addLedger("错题本巩固", settings.mistakeClearPoints);
  };

  const settleQuiz = (subject: SubjectKey, correct: number, total: number) => {
    const score = Math.round((correct / total) * 100);
    const rule = scoreToRule(score, settings.rewardRules);
    const label = `${subjects[subject].name}测验 ${score} 分`;
    addLedger(label, rule.points);
    addCoupon(label, rule.minutes);
    setStats((current) => ({
      ...current,
      todayMinutes: Math.min(settings.dailyMinutes, current.todayMinutes + 35),
      completed: { ...current.completed, quiz: true },
      streak: Math.max(1, current.streak),
      completedRounds: {
        ...getCompletedRounds(current),
        [subject]: Math.min(MAX_ROUNDS, getCompletedRounds(current)[subject] + 1)
      },
      quizHistory: [
        { id: nowId("quiz"), subject, score, correct, total, createdAt: new Date().toISOString() },
        ...current.quizHistory
      ].slice(0, 20),
      badges: score >= 90 && !current.badges.includes("钻石测验家") ? ["钻石测验家", ...current.badges] : current.badges
    }));
    return { score, rule };
  };

  const requestRedemption = (item: RewardStoreItem) => {
    if (points < item.cost || timeBalance < item.timeCost || item.stock <= 0) return;
    addLedger(`兑换：${item.name}`, -item.cost);
    if (item.timeCost > 0) {
      setCoupons((current) => [
        { id: nowId("coupon-used"), label: `兑换使用：${item.name}`, minutes: -item.timeCost, status: "approved", createdAt: new Date().toISOString() },
        ...current
      ]);
    }
    setRedemptions((current) => [
      { id: nowId("redeem"), itemId: item.id, itemName: item.name, cost: item.cost, status: "approved", createdAt: new Date().toISOString() },
      ...current
    ]);
    setSettings((current) => ({
      ...current,
      store: current.store.map((storeItem) => (storeItem.id === item.id ? { ...storeItem, stock: Math.max(0, storeItem.stock - 1) } : storeItem))
    }));
  };

  const updateRedemption = (redemption: Redemption, status: Redemption["status"]) => {
    setRedemptions((current) => current.map((item) => (item.id === redemption.id ? { ...item, status } : item)));
    if (status === "rejected") {
      addLedger(`兑换退回：${redemption.itemName}`, redemption.cost);
      setSettings((current) => ({
        ...current,
        store: current.store.map((item) => (item.id === redemption.itemId ? { ...item, stock: item.stock + 1 } : item))
      }));
    }
  };

  const updateCoupon = (coupon: TimeCoupon, status: TimeCoupon["status"]) => {
    setCoupons((current) => current.map((item) => (item.id === coupon.id ? { ...item, status } : item)));
  };

  const resetMonthlyProgress = () => {
    setLedger([]);
    setCoupons([]);
    setRedemptions([]);
    setMistakes([]);
    setStats(defaultStats);
    setQuizProgress({});
    setParentUnlocked(false);
    setQuizRunId((current) => current + 1);
    setScreen("world");
  };

  return (
    <div className={`game-shell screen-${screen}`}>
      <TopHud
        points={points}
        ticketCount={timeBalance}
        streak={stats.streak}
      />
      <main className="game-board">
        <section className="playfield" aria-label="薯条的世界">
          {screen === "world" && (
            <WorldScreen
              activeSubject={activeSubject}
              subjectProgress={subjectProgress}
              onSubject={startQuiz}
            />
          )}
          {screen === "quiz" && (
            <QuizScreen
              key={`${activeSubject}-${quizRunId}`}
              subject={activeSubject}
              round={activeRound}
              savedProgress={activeQuizProgress}
              onProgressSave={saveQuizProgress}
              onProgressClear={clearQuizProgress}
              onQuestionReward={grantQuestionReward}
              onMistake={addMistake}
              onSettle={settleQuiz}
              onMistakes={() => setScreen("mistakes")}
              onNextRound={() => setQuizRunId((current) => current + 1)}
            />
          )}
          {screen === "mistakes" && (
            <MistakeBookScreen
              mistakes={mistakes}
              activeSubject={activeSubject}
              complete={Boolean(stats.completed.mistakes)}
              onSubject={setActiveSubject}
              onUpdate={setMistakes}
              onComplete={completeMistakes}
            />
          )}
          {screen === "rewards" && (
            <RewardsScreen
              settings={settings}
              points={points}
              timeBalance={timeBalance}
              coupons={coupons}
              redemptions={redemptions}
              onRedeem={requestRedemption}
            />
          )}
          {screen === "parent" && (
            parentUnlocked ? (
              <ParentScreen
                settings={settings}
                setSettings={setSettings}
                coupons={coupons}
                redemptions={redemptions}
                onCoupon={updateCoupon}
                onRedemption={updateRedemption}
                onMonthlyReset={resetMonthlyProgress}
                mistakes={mistakes}
              />
            ) : (
              <ParentLockScreen onUnlock={() => setParentUnlocked(true)} />
            )
          )}
          {screen === "report" && (
            <ReportScreen settings={settings} stats={stats} mistakes={mistakes} ledger={ledger} coupons={coupons} />
          )}
        </section>
      </main>
      <InventoryNav active={screen} onNavigate={navigate} />
    </div>
  );
}

function TopHud({
  points,
  ticketCount,
  streak
}: {
  points: number;
  ticketCount: number;
  streak: number;
}) {
  return (
    <header className="hud">
      <div className="player-card">
        <div className="avatar" aria-hidden="true"><span /></div>
        <div className="player-copy">
          <div className="brand-row">
            <strong>薯条的世界</strong>
            <span>8</span>
          </div>
          <div className="xp-track"><span style={{ width: "0%" }} /></div>
          <b>0/1200</b>
        </div>
      </div>
      <div className="hud-resources" aria-label="学习资源">
        <HudPill label="积分" value={points} icon="★" asset="hud-star" />
        <HudPill label="时长券" value={ticketCount} icon="券" asset="hud-ticket" />
        <HudPill label="连续天数" value={streak} icon="火" asset="hud-fire" />
      </div>
    </header>
  );
}

function HudPill({ icon, label, value, asset }: { icon: string; label: string; value: string | number; asset: string }) {
  return (
    <div className="hud-pill">
      <span className={`pixel-icon ${asset}`}>{icon}</span>
      <small>{label}</small>
      <strong>{value}</strong>
    </div>
  );
}

function MinecraftActor({
  kind,
  role,
  moving,
  attacking,
  defeated
}: {
  kind: MinecraftActorKind;
  role: "player" | "monster";
  moving: boolean;
  attacking: boolean;
  defeated: boolean;
}) {
  const humanoidKinds: MinecraftActorKind[] = ["steve", "zombie", "skeleton", "pillager", "witch"];
  const variant = humanoidKinds.includes(kind) ? "humanoid" : kind === "creeper" ? "creeper" : kind === "cave-spider" ? "spider" : kind === "warden" ? "warden" : "cube";
  const classes = [
    "mc-actor",
    `mc-${role}`,
    `mc-${variant}`,
    `mc-texture-${kind}`,
    moving ? "moving" : "",
    attacking ? "attacking" : "",
    defeated ? "defeated" : ""
  ].filter(Boolean).join(" ");

  if (variant === "spider") {
    return (
      <div className={classes} aria-hidden="true">
        <span className="mc-piece mc-spider-body" />
        <span className="mc-piece mc-spider-head" />
        {Array.from({ length: 8 }).map((_, index) => <span className={`mc-spider-leg leg-${index + 1}`} key={index} />)}
      </div>
    );
  }

  if (variant === "cube" || variant === "warden") {
    return (
      <div className={classes} aria-hidden="true">
        <span className="mc-piece mc-cube-body" />
        <span className="mc-piece mc-cube-face" />
      </div>
    );
  }

  if (variant === "creeper") {
    return (
      <div className={classes} aria-hidden="true">
        <span className="mc-piece mc-head" />
        <span className="mc-piece mc-body" />
        <span className="mc-piece mc-right-leg" />
        <span className="mc-piece mc-left-leg" />
        <span className="mc-piece mc-back-leg-right" />
        <span className="mc-piece mc-back-leg-left" />
      </div>
    );
  }

  return (
    <div className={classes} aria-hidden="true">
      <span className="mc-piece mc-head" />
      <span className="mc-piece mc-body" />
      <span className="mc-piece mc-right-arm" />
      <span className="mc-piece mc-left-arm" />
      <span className="mc-piece mc-right-leg" />
      <span className="mc-piece mc-left-leg" />
      {role === "player" ? <span className="mc-sword" /> : null}
    </div>
  );
}

function WorldScreen({
  activeSubject,
  subjectProgress,
  onSubject
}: {
  activeSubject: SubjectKey;
  subjectProgress: Record<SubjectKey, number>;
  onSubject: (subject: SubjectKey) => void;
}) {
  return (
    <div className="world-screen">
      <div className="world-map">
        <img src="/assets/yuhai-voxel-map.png" alt="薯条的世界方块地图" />
        {subjectOrder.map((key) => {
          const subject = subjects[key];
          return (
            <button
              key={key}
              className={`zone-label ${subject.position} ${subject.color} ${activeSubject === key ? "active" : ""}`}
              onClick={() => onSubject(key)}
            >
              <span className={`zone-glyph zone-glyph-${key}`}>{subject.icon}</span>
              <strong>{subject.zone}</strong>
              <em>探索进度 {subjectProgress[key]}%</em>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function QuizScreen({
  subject,
  round,
  savedProgress,
  onProgressSave,
  onProgressClear,
  onQuestionReward,
  onMistake,
  onSettle,
  onMistakes,
  onNextRound
}: {
  subject: SubjectKey;
  round: number;
  savedProgress?: QuizProgress;
  onProgressSave: (progress: QuizProgress) => void;
  onProgressClear: (subject: SubjectKey, round: number) => void;
  onQuestionReward: (subject: SubjectKey, round: number, question: Question, slot: number, reward: QuestionReward) => void;
  onMistake: (question: Question, wrongAnswer: string) => void;
  onSettle: (subject: SubjectKey, correct: number, total: number) => { score: number; rule: RewardRule };
  onMistakes: () => void;
  onNextRound: () => void;
}) {
  const [questions] = useState(() => buildQuestionRound(subject, round));
  const restoredProgress = savedProgress?.subject === subject && savedProgress.round === round ? savedProgress : undefined;
  const restoredIndex = restoredProgress ? Math.min(questions.length - 1, Math.max(0, restoredProgress.index)) : 0;
  const [index, setIndex] = useState(restoredIndex);
  const [answers, setAnswers] = useState<Record<string, string>>(() => restoredProgress?.answers ?? {});
  const [bossArmed, setBossArmed] = useState(() => Boolean(restoredProgress?.bossArmed));
  const [bossDefeated, setBossDefeated] = useState(() => Boolean(restoredProgress?.bossDefeated));
  const [loot, setLoot] = useState<QuestionReward | null>(() => {
    if (!restoredProgress) return null;
    const restoredQuestion = questions[restoredIndex];
    const restoredAnswer = restoredProgress.answers[restoredQuestion.id];
    const restoredIsBoss = restoredIndex === questions.length - 1;
    if (restoredAnswer !== restoredQuestion.answer) return null;
    if (restoredIsBoss && !restoredProgress.bossDefeated) return null;
    return rewardForQuestion(restoredIndex + 1);
  });
  const [settlement, setSettlement] = useState<{ score: number; rule: RewardRule } | null>(null);
  const current = questions[index];
  const selected = answers[current.id];
  const scene = sceneConfigs[subject];
  const currentReward = rewardForQuestion(index + 1);
  const encounter = getQuestionEncounter(subject, round, index + 1);
  const finalEncounter = getQuestionEncounter(subject, round, questions.length);
  const isBoss = index === questions.length - 1;
  const isCorrect = Boolean(selected && selected === current.answer);
  const correctCount = useMemo(() => questions.filter((question) => answers[question.id] === question.answer).length, [answers, questions]);
  const isDone = Object.keys(answers).length === questions.length;

  useEffect(() => {
    const gameWindow = window as Window & {
      render_game_to_text?: () => string;
      advanceTime?: (ms: number) => void;
    };
    gameWindow.render_game_to_text = () => JSON.stringify({
      mode: settlement ? "result" : "quiz-adventure",
      subject,
      scene: scene.terrain,
      round,
      questionId: current.id,
      question: index + 1,
      total: questions.length,
      bankSize: getSubjectQuestionBank(subject).length,
      stem: current.stem,
      kind: current.kind,
      knowledgePoint: current.knowledgePoint,
      monster: { name: encounter.name, kind: encounter.kind, boss: isBoss },
      choices: current.choices,
      answerIndex: current.choices.indexOf(current.answer),
      selected: selected ?? null,
      correct: selected ? selected === current.answer : null,
      loot: loot ? { points: loot.points, minutes: loot.minutes, label: loot.label } : null,
      bossArmed,
      bossDefeated,
      correctCount,
      progressSavedAt: restoredProgress?.updatedAt ?? null,
      coordinateSystem: "CSS scene, origin top-left, x right, y down"
    });
    gameWindow.advanceTime = () => {};
    return () => {
      delete gameWindow.render_game_to_text;
      delete gameWindow.advanceTime;
    };
  }, [bossArmed, bossDefeated, correctCount, current.answer, current.choices, current.id, current.kind, current.knowledgePoint, current.stem, encounter.kind, encounter.name, index, isBoss, loot, questions.length, restoredProgress?.updatedAt, round, scene.terrain, selected, settlement, subject]);

  const persistProgress = (
    nextAnswers: Record<string, string>,
    nextIndex: number,
    nextBossArmed = bossArmed,
    nextBossDefeated = bossDefeated
  ) => {
    onProgressSave({
      subject,
      round,
      index: Math.min(questions.length - 1, Math.max(0, nextIndex)),
      answers: nextAnswers,
      bossArmed: nextBossArmed,
      bossDefeated: nextBossDefeated,
      updatedAt: new Date().toISOString()
    });
  };

  const selectAnswer = (choice: string) => {
    if (answers[current.id]) return;
    const nextAnswers = { ...answers, [current.id]: choice };
    setAnswers(nextAnswers);
    if (choice === current.answer) {
      if (isBoss) {
        persistProgress(nextAnswers, index, true, false);
        setBossArmed(true);
      } else {
        persistProgress(nextAnswers, index, false, false);
        onQuestionReward(subject, round, current, index + 1, currentReward);
        setLoot(currentReward);
      }
    } else {
      persistProgress(nextAnswers, index, false, false);
      onMistake(current, choice);
    }
  };

  const goNext = () => {
    setLoot(null);
    setBossArmed(false);
    setBossDefeated(false);
    setIndex((currentIndex) => Math.min(questions.length - 1, currentIndex + 1));
  };

  const attackBoss = () => {
    if (!bossArmed || bossDefeated) return;
    setBossDefeated(true);
    onQuestionReward(subject, round, current, index + 1, currentReward);
    setLoot(currentReward);
    persistProgress(answers, index, true, true);
  };

  const finish = () => {
    if (!settlement) {
      onProgressClear(subject, round);
      setSettlement(onSettle(subject, correctCount, questions.length));
    }
  };

  if (settlement) {
    const bossVictory = answers[questions[questions.length - 1].id] === questions[questions.length - 1].answer && bossDefeated;
    return (
      <section className={`screen-card result-screen adventure-result scene-${scene.className}`}>
        <div className="result-orb"><strong>{settlement.score}</strong><span>分</span></div>
        <h2>{scene.terrain}第 {round} 轮通关</h2>
        <p>薯条答对 {correctCount}/{questions.length} 题，{bossVictory ? `击退最终 Boss ${finalEncounter.name}` : `最终 Boss ${finalEncounter.name} 逃走了`}。每题宝箱积分已实时发放，通关加成获得 {settlement.rule.points} 积分{settlement.rule.minutes ? ` 和 ${settlement.rule.minutes} 分钟时长券` : ""}。</p>
        <div className="correction-list">
          {questions.filter((question) => answers[question.id] !== question.answer).map((question) => (
            <article className="correction-card" key={question.id}>
              <strong>{question.stem}</strong>
              <p>你的答案：{answers[question.id] || "未答"}；正确答案：{question.answer}</p>
              <p>{question.explanation}</p>
              <small>常见原因：{question.misconception}</small>
            </article>
          ))}
        </div>
        <div className="action-row">
          <button className="pixel-button" onClick={onMistakes}>订正错题</button>
          <button className="pixel-button primary" onClick={onNextRound}>进入下一轮</button>
        </div>
      </section>
    );
  }

  return (
    <section className={`adventure-screen scene-${scene.className}`}>
      <div className="adventure-head">
        <div>
          <p className="eyebrow">知识测验 · {scene.terrain}</p>
          <h2>第 {round} 轮 · 遭遇 {encounter.name}</h2>
        </div>
        <span className="screen-token">{index + 1}/{questions.length} · {current.kind}</span>
      </div>
      <div className="adventure-stage" aria-label={`${scene.terrain}战斗场景`}>
        <div className="stage-depth">
          <span />
          <span />
          <span />
        </div>
        <div className={`stage-monster ${isBoss ? "boss" : ""} ${selected && !isCorrect ? "angry" : ""} ${isCorrect ? "hit" : ""} ${bossDefeated ? "defeated" : ""}`}>
          <MinecraftActor kind={encounter.kind} role="monster" moving={!selected} attacking={Boolean(selected && !bossDefeated)} defeated={bossDefeated} />
          <strong>{encounter.name}</strong>
          <small>{isBoss ? "最后一题 · 大 BOSS" : "答题解锁宝箱"}</small>
        </div>
        <MinecraftActor kind="steve" role="player" moving={!selected} attacking={Boolean(selected)} defeated={false} />
        <div className="encounter-label">
          <strong>{subjects[subject].zone}</strong>
          <span>{current.knowledgePoint}</span>
        </div>
        {bossArmed && !bossDefeated ? (
          <button className="boss-attack pixel-button primary" onClick={attackBoss}>挥剑攻击 Boss</button>
        ) : null}
        {loot ? (
          <div className={`loot-popup ${loot.tone}`}>
            <span className="open-chest" />
            <strong>{loot.label} 自动打开</strong>
            <p>+{loot.points} 积分{loot.minutes ? ` / +${loot.minutes} 分钟券` : ""}</p>
          </div>
        ) : null}
      </div>
      <div className="question-box adventure-question">
        <div className="question-meta">
          <span>{current.knowledgePoint}</span>
          <span>{"★".repeat(current.difficulty)}</span>
          <span>{isBoss ? "金色大宝箱奖励最高" : `${currentReward.label} +${currentReward.points}`}</span>
        </div>
        {current.passage ? <div className="passage-box">{current.passage}</div> : null}
        <h3>{current.stem}</h3>
        <div className="choices">
          {current.choices.map((choice) => {
            const state = selected && choice === current.answer ? "correct" : selected === choice ? "wrong" : "";
            return (
              <button className={`choice ${state}`} key={choice} disabled={Boolean(selected)} onClick={() => selectAnswer(choice)}>
                {choice}
              </button>
            );
          })}
        </div>
        {selected ? (
          <div className={isCorrect ? "feedback correct" : "feedback wrong"}>
            <strong>{isCorrect ? (isBoss ? "答对了，Boss 露出破绽" : `${scene.chest} 掉落`) : "已自动加入错题本"}</strong>
            <p>正确答案：{current.answer}</p>
            <p>{current.explanation}</p>
            {!isCorrect ? <small>常见错误：{current.misconception}</small> : null}
          </div>
        ) : null}
      </div>
      <div className="quiz-footer">
        <div className="xp-track wide">
          <span style={{ width: `${Math.round(((index + (selected ? 1 : 0)) / questions.length) * 100)}%` }} />
        </div>
        <div className="action-row">
          {index < questions.length - 1 ? (
            <button className="pixel-button primary" disabled={!selected} onClick={goNext}>{isCorrect ? "收下宝箱，继续前进" : "继续追踪怪物"}</button>
          ) : (
            <button className="pixel-button primary" disabled={!isDone || (isCorrect && !bossDefeated)} onClick={finish}>结算奖励</button>
          )}
        </div>
      </div>
    </section>
  );
}

function MistakeBookScreen({
  mistakes,
  activeSubject,
  complete,
  onSubject,
  onUpdate,
  onComplete
}: {
  mistakes: MistakeBookItem[];
  activeSubject: SubjectKey;
  complete: boolean;
  onSubject: (subject: SubjectKey) => void;
  onUpdate: (next: MistakeBookItem[] | ((current: MistakeBookItem[]) => MistakeBookItem[])) => void;
  onComplete: () => void;
}) {
  const [filter, setFilter] = useState<"all" | SubjectKey | MistakeStatus>("all");
  const visible = mistakes.filter((item) => {
    if (filter === "all") return true;
    if (filter === "focus" || filter === "reviewing" || filter === "mastered") return item.status === filter;
    return item.question.subject === filter;
  });

  const mark = (id: string, status: MistakeStatus) => {
    onUpdate((current) => current.map((item) => (item.id === id ? { ...item, status, masteredStreak: status === "mastered" ? Math.max(2, item.masteredStreak + 1) : item.masteredStreak } : item)));
  };

  const retryCorrect = (id: string) => {
    onUpdate((current) => current.map((item) => {
      if (item.id !== id) return item;
      const streak = item.masteredStreak + 1;
      return { ...item, masteredStreak: streak, status: streak >= 2 ? "mastered" : "reviewing" };
    }));
  };

  return (
    <section className="screen-card">
      <div className="screen-heading">
        <p className="eyebrow">错题本</p>
        <h2>自动收集测验错题</h2>
        <span className="screen-token">{mistakes.filter((item) => item.status !== "mastered").length} 道待巩固</span>
      </div>
      <div className="filter-bar">
        <button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>全部</button>
        {subjectOrder.map((subject) => (
          <button key={subject} className={filter === subject || activeSubject === subject ? "active" : ""} onClick={() => { setFilter(subject); onSubject(subject); }}>{subjects[subject].name}</button>
        ))}
        <button className={filter === "focus" ? "active" : ""} onClick={() => setFilter("focus")}>重点</button>
        <button className={filter === "mastered" ? "active" : ""} onClick={() => setFilter("mastered")}>已掌握</button>
      </div>
      {visible.length === 0 ? (
        <div className="empty-state"><strong>错题箱暂时是空的</strong><p>知识测验答错后会自动进入这里，并带着详细解题思路。</p></div>
      ) : (
        <div className="mistake-list">
          {visible.map((item) => (
            <article className={`mistake-card status-${item.status}`} key={item.id}>
              <div className="mistake-head"><span>{subjects[item.question.subject].name}</span><span>{item.question.knowledgePoint}</span><span>错 {item.errorCount} 次</span></div>
              {item.question.passage ? <div className="passage-box compact">{item.question.passage}</div> : null}
              <h3>{item.question.stem}</h3>
              <p>你的答案：{item.wrongAnswer}</p>
              <div className="answer-box"><strong>正确答案：{item.question.answer}</strong><p>{item.question.explanation}</p><small>常见错误原因：{item.question.misconception}</small></div>
              <div className="action-row">
                <button className="pixel-button compact" onClick={() => retryCorrect(item.id)}>再做一次答对了</button>
                <button className="pixel-button compact" onClick={() => mark(item.id, "focus")}>加入重点错题</button>
                <button className="pixel-button compact primary" onClick={() => mark(item.id, "mastered")}>我已经懂了</button>
              </div>
            </article>
          ))}
        </div>
      )}
      <div className="action-row">
        <button className="pixel-button primary" disabled={complete} onClick={onComplete}>{complete ? "错题巩固已计入进度" : "完成错题巩固"}</button>
      </div>
    </section>
  );
}

function RewardsScreen({
  settings,
  points,
  timeBalance,
  coupons,
  redemptions,
  onRedeem
}: {
  settings: ParentSettings;
  points: number;
  timeBalance: number;
  coupons: TimeCoupon[];
  redemptions: Redemption[];
  onRedeem: (item: RewardStoreItem) => void;
}) {
  return (
    <section className="screen-card">
      <div className="screen-heading"><p className="eyebrow">奖励箱</p><h2>每月兑换奖品</h2><span className="screen-token">余额 {points} 积分 / {timeBalance} 分钟券</span></div>
      <div className="store-grid">
        {settings.store.map((item) => (
          <article className="store-card" key={item.id}>
            <span className="store-category">{item.category}</span>
            <h3>{item.name}</h3>
            <p>兑换后立即扣除对应积分和时长券，并写入兑换记录。</p>
            <div className="store-meta"><strong>{item.cost} 积分</strong><span>{item.timeCost} 分钟券</span><span>库存 {item.stock}</span></div>
            <button className="pixel-button compact primary" disabled={points < item.cost || timeBalance < item.timeCost || item.stock <= 0} onClick={() => onRedeem(item)}>立即兑换</button>
          </article>
        ))}
      </div>
      <div className="two-column">
        <article className="minecraft-card"><h3>游戏时长券</h3>{coupons.length === 0 ? <p>完成高分测验后会出现时长券。</p> : null}{coupons.slice(0, 5).map((coupon) => <div className="ledger-row" key={coupon.id}><span>{coupon.label}</span><strong>{coupon.minutes} 分 · {statusLabel(coupon.status)}</strong></div>)}</article>
        <article className="minecraft-card"><h3>兑换记录</h3>{redemptions.length === 0 ? <p>还没有兑换申请。</p> : null}{redemptions.slice(0, 5).map((item) => <div className="ledger-row" key={item.id}><span>{item.itemName}</span><strong>{statusLabel(item.status)}</strong></div>)}</article>
      </div>
    </section>
  );
}

function ParentLockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password === PARENT_PASSWORD) {
      setError("");
      onUnlock();
      return;
    }
    setError("密码不正确，请重新输入");
  };

  return (
    <section className="screen-card parent-lock">
      <div className="lock-icon" aria-hidden="true" />
      <p className="eyebrow">家长中心</p>
      <h2>请输入家长验证密码</h2>
      <p>输入正确密码后才能查看和操作积分规则、兑换规则、奖品和月度清零。</p>
      <form className="lock-form" onSubmit={submit}>
        <label>验证密码<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoFocus placeholder="请输入 6 位密码" /></label>
        <button className="pixel-button primary" type="submit">进入家长中心</button>
      </form>
      {error ? <p className="settings-notice danger-text">{error}</p> : null}
    </section>
  );
}

function ParentScreen({
  settings,
  setSettings,
  coupons,
  redemptions,
  onCoupon,
  onRedemption,
  onMonthlyReset,
  mistakes
}: {
  settings: ParentSettings;
  setSettings: (next: ParentSettings | ((current: ParentSettings) => ParentSettings)) => void;
  coupons: TimeCoupon[];
  redemptions: Redemption[];
  onCoupon: (coupon: TimeCoupon, status: TimeCoupon["status"]) => void;
  onRedemption: (redemption: Redemption, status: Redemption["status"]) => void;
  onMonthlyReset: () => void;
  mistakes: MistakeBookItem[];
}) {
  const [draftSettings, setDraftSettings] = useState(settings);
  const [draftItem, setDraftItem] = useState({ name: "", category: "小奖品", cost: 50, timeCost: 0, stock: 1 });
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const pendingCoupons = coupons.filter((coupon) => coupon.status === "pending");
  const pendingRedemptions = redemptions.filter((item) => item.status === "pending");

  const updateRule = (id: string, patch: Partial<RewardRule>) => {
    setDraftSettings((current) => ({ ...current, rewardRules: current.rewardRules.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule)) }));
  };
  const updateStore = (id: string, patch: Partial<RewardStoreItem>) => {
    setDraftSettings((current) => ({ ...current, store: current.store.map((item) => (item.id === id ? { ...item, ...patch } : item)) }));
  };
  const addStoreItem = () => {
    if (!draftItem.name.trim()) return;
    setDraftSettings((current) => ({
      ...current,
      store: [...current.store, { id: nowId("store"), name: draftItem.name.trim(), category: draftItem.category, cost: Number(draftItem.cost), timeCost: Number(draftItem.timeCost), stock: Number(draftItem.stock), needsConfirm: true }]
    }));
    setDraftItem({ name: "", category: "小奖品", cost: 50, timeCost: 0, stock: 1 });
  };
  const confirmPassword = () => {
    if (password !== PARENT_PASSWORD) {
      setNotice("确认密码不正确");
      return false;
    }
    return true;
  };
  const saveDraft = () => {
    if (!confirmPassword()) return;
    setSettings(draftSettings);
    setNotice("设置已确认保存");
  };
  const resetMonth = () => {
    if (!confirmPassword()) return;
    onMonthlyReset();
    setDraftSettings(defaultSettings);
    setNotice("本月进度、积分、时长券和错题已重置为 0");
  };
  const guardedCoupon = (coupon: TimeCoupon, status: TimeCoupon["status"]) => {
    if (!confirmPassword()) return;
    onCoupon(coupon, status);
    setNotice(status === "approved" ? "时长券已确认" : "时长券已拒绝");
  };
  const guardedRedemption = (redemption: Redemption, status: Redemption["status"]) => {
    if (!confirmPassword()) return;
    onRedemption(redemption, status);
    setNotice(status === "approved" ? "兑换已确认" : "兑换已拒绝并退回积分");
  };

  return (
    <section className="screen-card parent-screen">
      <div className="screen-heading"><p className="eyebrow">家长中心</p><h2>规则、兑换和报告设置</h2><span className="screen-token">{pendingCoupons.length + pendingRedemptions.length} 个待确认</span></div>
      <div className="parent-grid">
        <article className="settings-panel">
          <h3>学习设置</h3>
          <label>主角名字<input value={draftSettings.childName} onChange={(event) => setDraftSettings({ ...draftSettings, childName: event.target.value })} /></label>
          <div className="form-row">
            <label>每日目标<input type="number" min={40} max={60} value={draftSettings.dailyMinutes} onChange={(event) => setDraftSettings({ ...draftSettings, dailyMinutes: Number(event.target.value) })} /></label>
            <label>周时长上限<input type="number" value={draftSettings.weeklyGameLimit} onChange={(event) => setDraftSettings({ ...draftSettings, weeklyGameLimit: Number(event.target.value) })} /></label>
          </div>
        </article>
        <article className="settings-panel">
          <h3>积分规则</h3>
          {draftSettings.rewardRules.map((rule) => (
            <div className="rule-row" key={rule.id}>
              <strong>{rule.label}</strong>
              <label>积分<input type="number" value={rule.points} onChange={(event) => updateRule(rule.id, { points: Number(event.target.value) })} /></label>
              <label>时长<input type="number" value={rule.minutes} onChange={(event) => updateRule(rule.id, { minutes: Number(event.target.value) })} /></label>
            </div>
          ))}
          <label>错题本奖励<input type="number" value={draftSettings.mistakeClearPoints} onChange={(event) => setDraftSettings({ ...draftSettings, mistakeClearPoints: Number(event.target.value) })} /></label>
        </article>
        <article className="settings-panel wide-panel">
          <h3>兑换规则和奖品</h3>
          <div className="store-editor">
            <div className="store-edit-header"><span>奖品名称</span><span>奖品类型</span><span>积分价格</span><span>时长券分钟</span><span>库存</span><span>操作</span></div>
            {draftSettings.store.map((item) => (
              <div className="store-edit-row" key={item.id}>
                <label>奖品名称<input value={item.name} onChange={(event) => updateStore(item.id, { name: event.target.value })} /></label>
                <label>奖品类型<input value={item.category} onChange={(event) => updateStore(item.id, { category: event.target.value })} /></label>
                <label>积分价格<input type="number" value={item.cost} onChange={(event) => updateStore(item.id, { cost: Number(event.target.value) })} /></label>
                <label>时长券分钟<input type="number" value={item.timeCost} onChange={(event) => updateStore(item.id, { timeCost: Number(event.target.value) })} /></label>
                <label>库存<input type="number" value={item.stock} onChange={(event) => updateStore(item.id, { stock: Number(event.target.value) })} /></label>
                <button className="mini-button" onClick={() => setDraftSettings((current) => ({ ...current, store: current.store.filter((storeItem) => storeItem.id !== item.id) }))}>下架</button>
              </div>
            ))}
            <div className="store-edit-row add-row">
              <label>奖品名称<input placeholder="新奖品名称" value={draftItem.name} onChange={(event) => setDraftItem({ ...draftItem, name: event.target.value })} /></label>
              <label>奖品类型<input value={draftItem.category} onChange={(event) => setDraftItem({ ...draftItem, category: event.target.value })} /></label>
              <label>积分价格<input type="number" value={draftItem.cost} onChange={(event) => setDraftItem({ ...draftItem, cost: Number(event.target.value) })} /></label>
              <label>时长券分钟<input type="number" value={draftItem.timeCost} onChange={(event) => setDraftItem({ ...draftItem, timeCost: Number(event.target.value) })} /></label>
              <label>库存<input type="number" value={draftItem.stock} onChange={(event) => setDraftItem({ ...draftItem, stock: Number(event.target.value) })} /></label>
              <button className="mini-button primary" onClick={addStoreItem}>新增</button>
            </div>
          </div>
        </article>
        <article className="settings-panel wide-panel">
          <h3>确认修改和月度清零</h3>
          <p>兑换规则、奖品和学习设置修改后，需要输入确认密码才会生效。每月兑换完成后，也可以把积分、时长券、探索进度、错题记录重置为 0。</p>
          <div className="confirm-row">
            <label>确认密码<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="请输入确认密码" /></label>
            <button className="mini-button primary" onClick={saveDraft}>确认保存修改</button>
            <button className="mini-button danger" onClick={resetMonth}>本月兑换后清零</button>
          </div>
          {notice ? <p className="settings-notice">{notice}</p> : null}
        </article>
        <article className="settings-panel">
          <h3>待确认时长券</h3>
          {pendingCoupons.length === 0 ? <p>暂无待确认时长券。</p> : null}
          {pendingCoupons.map((coupon) => <div className="approval-row" key={coupon.id}><span>{coupon.label}</span><strong>{coupon.minutes} 分</strong><button onClick={() => guardedCoupon(coupon, "approved")}>确认</button><button onClick={() => guardedCoupon(coupon, "rejected")}>拒绝</button></div>)}
        </article>
        <article className="settings-panel">
          <h3>待确认兑换</h3>
          {pendingRedemptions.length === 0 ? <p>暂无待确认兑换。</p> : null}
          {pendingRedemptions.map((item) => <div className="approval-row" key={item.id}><span>{item.itemName}</span><strong>{item.cost} 分</strong><button onClick={() => guardedRedemption(item, "approved")}>确认</button><button onClick={() => guardedRedemption(item, "rejected")}>拒绝</button></div>)}
        </article>
        <article className="settings-panel">
          <h3>AI 内容反馈</h3>
          <p>最近错题 {mistakes.length} 道。英语题库按私立学校水平调整，覆盖典范英语、myON 常见词汇和阅读理解能力。</p>
          <div className="feedback-tags"><span>答案错误</span><span>太难</span><span>解释不清楚</span></div>
        </article>
      </div>
    </section>
  );
}

function ReportScreen({
  settings,
  stats,
  mistakes,
  ledger,
  coupons
}: {
  settings: ParentSettings;
  stats: LearningStats;
  mistakes: MistakeBookItem[];
  ledger: LedgerEntry[];
  coupons: TimeCoupon[];
}) {
  const completedRounds = getCompletedRounds(stats);
  const subjectAccuracy = subjectOrder.map((subject) => {
    const attempts = stats.quizHistory.filter((history) => history.subject === subject);
    const avg = attempts.length ? Math.round(attempts.reduce((sum, attempt) => sum + attempt.score, 0) / attempts.length) : 0;
    const progress = Math.min(100, Math.round((completedRounds[subject] / MAX_ROUNDS) * 100));
    return { subject, avg, progress };
  });
  const weekPoints = ledger.reduce((sum, entry) => sum + Math.max(0, entry.points), 0);
  const generatedMinutes = coupons.reduce((sum, coupon) => sum + coupon.minutes, 0);
  const focusMistakes = mistakes.filter((item) => item.status !== "mastered");

  return (
    <section className="screen-card report-screen">
      <div className="screen-heading"><p className="eyebrow">学习报告</p><h2>{settings.childName} 本周冒险记录</h2><span className="screen-token">{stats.todayMinutes}/{settings.dailyMinutes} 分钟</span></div>
      <div className="report-metrics">
        <Metric title="今日完成" value={`${Math.round((stats.todayMinutes / settings.dailyMinutes) * 100)}%`} note="40-60 分钟目标" />
        <Metric title="本周积分" value={weekPoints} note="测验和错题奖励" />
        <Metric title="错题待巩固" value={focusMistakes.length} note="连续答对后降级" />
        <Metric title="时长券" value={`${generatedMinutes}分`} note="需家长确认" />
      </div>
      <div className="two-column">
        <article className="minecraft-card">
          <h3>各学科掌握度</h3>
          {subjectAccuracy.map((item) => <div className="subject-bar" key={item.subject}><span>{subjects[item.subject].name}</span><div className="xp-track wide"><span style={{ width: `${item.progress}%` }} /></div><strong>{item.progress}%</strong></div>)}
        </article>
        <article className="minecraft-card">
          <h3>AI 学习建议</h3>
          <p>下周建议把英语放在高优先级，重点训练 Odd one out 的分类逻辑、Read and write 的上下文线索，以及 myON 式短文推理题。</p>
          <div className="feedback-tags"><span>English: context clues</span><span>Odd one out</span><span>Reading inference</span></div>
        </article>
      </div>
    </section>
  );
}

function Metric({ title, value, note }: { title: string; value: string | number; note: string }) {
  return <article className="metric-card"><span>{title}</span><strong>{value}</strong><small>{note}</small></article>;
}

function InventoryNav({ active, onNavigate }: { active: ScreenKey; onNavigate: (screen: ScreenKey) => void }) {
  const items: Array<{ key: ScreenKey; label: string; icon: string; iconClass: string }> = [
    { key: "world", label: "世界", icon: "■", iconClass: "nav-world" },
    { key: "mistakes", label: "错题", icon: "错", iconClass: "nav-mistakes" },
    { key: "report", label: "报告", icon: "图", iconClass: "nav-report" },
    { key: "rewards", label: "奖励", icon: "箱", iconClass: "nav-rewards" },
    { key: "parent", label: "家长", icon: "箱", iconClass: "nav-parent" }
  ];
  return (
    <nav className="inventory-nav" aria-label="主导航">
      {items.map((item) => (
        <button key={item.key} className={active === item.key ? "active" : ""} onClick={() => onNavigate(item.key)}>
          <span className={`nav-icon ${item.iconClass}`}>{item.icon}</span><strong>{item.label}</strong>
        </button>
      ))}
    </nav>
  );
}

function statusLabel(status: "pending" | "approved" | "rejected") {
  if (status === "approved") return "已确认";
  if (status === "rejected") return "已拒绝";
  return "待确认";
}

export default App;
