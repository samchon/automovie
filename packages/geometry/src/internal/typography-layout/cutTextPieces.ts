/**
 * Cut a paragraph into the pieces no line may part.
 *
 * Only the first piece can lack a visible character. Every other one starts at
 * the character after a break, which is neither a space nor a zero width space.
 */
export function cutTextPieces(paragraph: string): string[] {
  const segments: string[] = [];
  const starts: number[] = [];
  const kinds: Kind[] = [];
  for (const { segment, index } of GRAPHEMES.segment(paragraph)) {
    segments.push(segment);
    starts.push(index);
    kinds.push(kindOf(segment));
  }
  let words: Set<number> | undefined;
  const pieces: string[] = [];
  let piece: string = "";
  // The last character that is no space, which decides over the spaces after it.
  let last: number = -1;
  for (let at: number = 0; at < segments.length; ++at) {
    if (
      at !== 0 &&
      (last === at - 1 && kinds[last] === "dictionary" && kinds[at] === "dictionary"
        ? (words ??= wordStarts(paragraph)).has(starts[at]!)
        : mayBreak(segments, kinds, last, at))
    ) {
      pieces.push(piece);
      piece = "";
    }
    piece += segments[at]!;
    if (kinds[at] !== "space") last = at;
  }
  if (piece !== "") pieces.push(piece);
  return pieces;
}

function wordStarts(paragraph: string): Set<number> {
  const starts: Set<number> = new Set();
  for (const { index } of WORDS.segment(paragraph)) starts.add(index);
  return starts;
}

type Kind =
  | "aksara"
  | "aksaraStart"
  | "breakAfter"
  | "close"
  | "dash"
  | "dictionary"
  | "exclamation"
  | "final"
  | "glue"
  | "hebrew"
  | "hyphen"
  | "ideograph"
  | "infix"
  | "initial"
  | "inseparable"
  | "joiner"
  | "letter"
  | "number"
  | "open"
  | "parenthesis"
  | "postfix"
  | "prefix"
  | "quote"
  | "slash"
  | "small"
  | "space"
  | "wideOpen"
  | "wordHyphen"
  | "zeroWidthSpace";

/**
 * Whether a line may end before the character `at`, where `last` is the nearest
 * one before it that is no space, or -1 without one. The rules of the annex
 * stand in their order, and the first that applies decides.
 */
function mayBreak(
  segments: readonly string[],
  kinds: readonly Kind[],
  last: number,
  at: number,
): boolean {
  const before: Kind | undefined = kinds[last];
  const after: Kind = kinds[at]!;
  const next: Kind | undefined = kinds[at + 1];
  const spaced: boolean = at - last > 1;
  // LB7, LB8
  if (after === "space" || after === "zeroWidthSpace") return false;
  if (before === "zeroWidthSpace") return true;
  // LB8a, LB11, LB12, LB12a
  if (after === "joiner") return false;
  if (!spaced) {
    if (before === "joiner" || before === "glue") return false;
    if (segments[last]!.endsWith("\u200D")) return false;
    if (after === "glue" && !isHyphen(before) && before !== "breakAfter")
      return false;
  }
  // LB13, LB14
  if (
    after === "close" ||
    after === "parenthesis" ||
    after === "exclamation" ||
    after === "slash"
  )
    return false;
  if (before === "open" || before === "wideOpen") return false;
  // LB15a to LB15d
  if (before === "initial" && BEFORE_QUOTATION.has(kinds[last - 1])) return false;
  if (after === "final" && AFTER_QUOTATION.has(next)) return false;
  if (after === "infix") return spaced && next === "number";
  // LB16, LB17, LB18
  if (after === "small" && (before === "close" || before === "parenthesis"))
    return false;
  if (after === "dash" && before === "dash") return false;
  if (spaced) return true;
  // LB19, LB19a
  if (
    isQuote(after) &&
    (after !== "initial" || !isEastAsian(segments[last]) || !isEastAsian(segments[at + 1]))
  )
    return false;
  if (
    isQuote(before) &&
    (before !== "final" || !isEastAsian(segments[last - 1]) || !isEastAsian(segments[at]))
  )
    return false;
  // LB20a, LB21a
  if (isHyphen(before)) {
    const earlier: Kind | undefined = kinds[last - 1];
    if (BEFORE_WORD.has(earlier) && isLetter(after)) return false;
    if (earlier === "hebrew" && after !== "hebrew") return false;
  }
  // LB21, LB22
  if (
    after === "small" ||
    isHyphen(after) ||
    after === "breakAfter" ||
    after === "inseparable"
  )
    return false;
  // LB28a. A segment already holds the marks of its letter, so only the breaks
  // between two letters are left to decide.
  if (isAksara(kinds, segments, last)) {
    if (VIRAMA_END.test(segments[last]!)) {
      if (after === "aksara" || segments[at]!.startsWith(DOTTED_CIRCLE)) return false;
    } else if (FINAL_CONSONANT.test(segments[at]!) && isAksara(kinds, segments, at))
      return false;
  }
  // LB25. A sign stays with its number behind the points or a closing bracket.
  if ((after === "prefix" || after === "postfix") && endsNumber(kinds, last))
    return false;
  switch (before) {
    // LB21b, LB25
    case "slash":
      return after !== "number" && after !== "hebrew";
    // LB25
    case "hyphen":
      return after !== "number";
    // LB25, LB29
    case "infix":
      return !isWord(after);
    // LB30
    case "parenthesis":
      return !isWord(after);
    // LB23a
    case "ideograph":
      return after !== "postfix";
    case "prefix":
      return OUTSIDE_WORD.has(after);
    // LB23 to LB25, LB28, LB30
    case "dictionary":
    case "hebrew":
    case "letter":
    case "number":
    case "postfix":
      return after === "ideograph" || OUTSIDE_WORD.has(after);
    case undefined:
    case "aksara":
    case "aksaraStart":
    case "breakAfter":
    case "close":
    case "dash":
    case "exclamation":
    case "final":
    case "glue":
    case "initial":
    case "inseparable":
    case "joiner":
    case "quote":
    case "small":
    case "space":
    case "wordHyphen":
      return true;
  }
}

function isQuote(kind: Kind | undefined): boolean {
  return kind === "quote" || kind === "initial" || kind === "final";
}

function isHyphen(kind: Kind | undefined): boolean {
  return kind === "hyphen" || kind === "wordHyphen";
}

function isLetter(kind: Kind): boolean {
  return kind === "letter" || kind === "hebrew" || kind === "dictionary";
}

function isWord(kind: Kind): boolean {
  return kind === "number" || isLetter(kind);
}

/**
 * Whether a number ends at a character: a digit, the points and slashes behind
 * it, or one closing bracket behind those.
 */
function endsNumber(kinds: readonly Kind[], last: number): boolean {
  let at: number = last;
  if (kinds[at] === "close" || kinds[at] === "parenthesis") --at;
  while (kinds[at] === "infix" || kinds[at] === "slash") --at;
  return kinds[at] === "number";
}

/** Whether a character is of class AK or AS, or the dotted circle. */
function isAksara(
  kinds: readonly Kind[],
  segments: readonly string[],
  at: number,
): boolean {
  return (
    kinds[at] === "aksara" ||
    kinds[at] === "aksaraStart" ||
    segments[at]!.startsWith(DOTTED_CIRCLE)
  );
}

/** Whether a character is East Asian, `undefined` being either end of the text. */
function isEastAsian(segment: string | undefined): boolean {
  return segment !== undefined && EAST_ASIAN.test(segment);
}

/** What parts from the word, number or sign that it follows. */
const OUTSIDE_WORD: ReadonlySet<Kind> = new Set<Kind>([
  "aksara",
  "aksaraStart",
  "dash",
  "initial",
  "wideOpen",
]);

/** What stands before the hyphen that opens a word, `undefined` at the start. */
const BEFORE_WORD: ReadonlySet<Kind | undefined> = new Set<Kind | undefined>([
  undefined,
  "glue",
  "space",
  "zeroWidthSpace",
]);

/** The circle that stands in for a letter under a mark. */
const DOTTED_CIRCLE: string = "\u25CC";

/** A virama, class VI, with no letter after it. */
const VIRAMA_END: RegExp =
  /[\u1B44\uA9C0\u{11046}\u{1134D}\u{113D0}\u{1193E}\u{11F42}][\p{M}\u200D]*$/u;

/** A consonant that closes the syllable of the letter before, class VF. */
const FINAL_CONSONANT: RegExp = /[\u1BF2\u1BF3]/u;

/**
 * The blocks of wide, fullwidth and halfwidth characters, and the pictographs
 * drawn as pictures. Hangul is left out, since Korean breaks at spaces.
 */
const EAST_ASIAN: RegExp =
  /^(?:(?![\u{1F1E6}-\u{1F1FF}])\p{Emoji_Presentation}|[\u20A9\u2329\u232A\u2630-\u2637\u268A-\u268F\u2E80-\u303E\u3041-\u3130\u3190-\u3247\u3250-\uA4C6\uF900-\uFAFF\uFE10-\uFE19\uFE30-\uFE6B\uFF01-\uFF9F\uFFE0-\uFFEE\u{16FE0}-\u{18DF2}\u{18E00}-\u{191D2}\u{1AFF0}-\u{1B2FB}\u{1D300}-\u{1D356}\u{1D360}-\u{1D376}\u{1F200}-\u{1F265}\u{20000}-\u{3FFFD}])/u;

/** What stands before a quotation mark that opens, `undefined` at the start. */
const BEFORE_QUOTATION: ReadonlySet<Kind | undefined> = new Set<Kind | undefined>([
  undefined,
  "final",
  "glue",
  "initial",
  "open",
  "quote",
  "space",
  "wideOpen",
  "zeroWidthSpace",
]);

/** What stands after a quotation mark that closes, `undefined` at the end. */
const AFTER_QUOTATION: ReadonlySet<Kind | undefined> = new Set<Kind | undefined>([
  undefined,
  "close",
  "exclamation",
  "final",
  "glue",
  "infix",
  "initial",
  "joiner",
  "parenthesis",
  "quote",
  "slash",
  "space",
  "zeroWidthSpace",
]);

function kindOf(segment: string): Kind {
  const code: number = segment.charCodeAt(0);
  return code < 0x80 ? ASCII_KINDS[code]! : matchKind(segment);
}

function matchKind(segment: string): Kind {
  for (let i: number = 0; i < KINDS.length; ++i) {
    const entry: readonly [Kind, RegExp] = KINDS[i]!;
    if (entry[1].test(segment)) return entry[0];
  }
  return "letter";
}

/**
 * The first pattern that a character meets gives its kind. A tab counts as a
 * space, since both are dropped where a line breaks.
 */
const KINDS: readonly (readonly [Kind, RegExp])[] = [
  ["space", /^[ \t]/u],
  ["zeroWidthSpace", /^\u200B/u],
  ["joiner", /^[\u2060\uFEFF]/u],
  ["glue", /^[\u00A0\u2007\u2011\u202F]/u],
  ["hyphen", /^-/u],
  ["wordHyphen", /^[\u00AD\u058A\u05BE\u1400\u2010\u2E17\u2E40\u2E5D\u{10D6E}\u{10EAD}]/u],
  ["dash", /^[\u2014\u2E3A\u2E3B]/u],
  // Every space that does not hold its neighbours together lets a line end.
  ["breakAfter", /^[|\u0964\u0965\u2012\u2013\u2027\p{Zs}]/u],
  ["inseparable", /^[\u2024-\u2026\u22EF\uFE19]/u],
  ["parenthesis", /^[)\]]/u],
  ["exclamation", /^[!?\u061B\u061D-\u061F\u06D4\uFE15\uFE16\uFE56\uFE57\uFF01\uFF1F]/u],
  ["close", /^[\u3001\u3002\uFE11\uFE12\uFE50\uFE52\uFF0C\uFF0E\uFF61\uFF64\p{Pe}]/u],
  ["infix", /^[,.:;\u037E\u0589\u060C\u060D\u2044\uFE10\uFE13\uFE14]/u],
  ["slash", /^\//u],
  ["wideOpen", /^(?=\p{Ps})[\u2329\u3008-\u301D\uFE17-\uFE5D\uFF08-\uFF62]/u],
  ["open", /^[\p{Ps}\u00A1\u00BF]/u],
  ["initial", /^\p{Pi}/u],
  ["final", /^\p{Pf}/u],
  ["quote", /^["']/u],
  [
    "small",
    /^[\u203C\u203D\u2047-\u2049\u3005\u301C\u303B\u3041\u3043\u3045\u3047\u3049\u3063\u3083\u3085\u3087\u308E\u3095\u3096\u309B-\u309E\u30A0\u30A1\u30A3\u30A5\u30A7\u30A9\u30C3\u30E3\u30E5\u30E7\u30EE\u30F5\u30F6\u30FB-\u30FE\u31F0-\u31FF\uFE54\uFE55\uFF1A\uFF1B\uFF65\uFF67-\uFF70]/u,
  ],
  ["postfix", /^[%\u00A2\u00B0\u2030-\u2037\u2103\u2109\uFF05\uFFE0]/u],
  ["prefix", /^[+\\\u00B1\u2116\u2212\u2213\p{Sc}]/u],
  // Classes AK and AS, behind the letter of class AP that a segment may open with.
  [
    "aksara",
    /^[\u{11003}\u{11004}\u{113D1}\u{1193F}\u{11941}\u{11F02}]?[\u1B05-\u1B33\u1B45-\u1B4C\uA984-\uA9B2\u{11005}-\u{11037}\u{11071}\u{11072}\u{11075}\u{11305}-\u{1130C}\u{1130F}\u{11310}\u{11313}-\u{11328}\u{1132A}-\u{11330}\u{11332}\u{11333}\u{11335}-\u{11339}\u{11360}\u{11361}\u{11392}-\u{113B5}\u{11900}-\u{11906}\u{11909}\u{1190C}-\u{11913}\u{11915}\u{11916}\u{11918}-\u{1192F}\u{11F04}-\u{11F10}\u{11F12}-\u{11F33}]/u,
  ],
  [
    "aksaraStart",
    /^[\u{11003}\u{11004}\u{113D1}\u{1193F}\u{11941}\u{11F02}]?[\u1B50-\u1B59\u1BC0-\u1BE5\uA9D0-\uA9D9\uAA00-\uAA28\uAA50-\uAA59\u{11066}-\u{1106F}\u{11350}\u{1135E}\u{1135F}\u{11380}-\u{11389}\u{1138B}\u{1138E}\u{11390}\u{11391}\u{11950}-\u{11959}\u{11EE0}-\u{11EF1}\u{11F50}-\u{11F59}\u{16100}-\u{1611D}\u{16130}-\u{16139}]/u,
  ],
  ["hebrew", /^(?=\p{L})[\u0590-\u05FF\uFB1D-\uFB4F]/u],
  ["number", /^\p{Nd}/u],
  [
    "dictionary",
    /^[\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u,
  ],
  [
    "ideograph",
    /^[\p{Ideographic}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Bopomofo}\p{Script=Yi}\u3000-\u303F\u3200-\u33FF\uFF02-\uFF5A]/u,
  ],
  // A pictograph drawn as text, such as a trade mark sign, belongs to its word.
  [
    "ideograph",
    /^(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F|(?=\p{Extended_Pictographic})[\u{1F000}-\u{1FAFF}])/u,
  ],
];

/** The kinds of `0x00..0x7F`, which most text needs. */
const ASCII_KINDS: readonly Kind[] = Array.from(
  { length: 128 },
  (_: unknown, code: number): Kind => matchKind(String.fromCharCode(code)),
);

const GRAPHEMES: Intl.Segmenter = new Intl.Segmenter("und", {
  granularity: "grapheme",
});

const WORDS: Intl.Segmenter = new Intl.Segmenter("und", {
  granularity: "word",
});
