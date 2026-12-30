/** Cut a paragraph into the pieces no line may part. */
export function cutTextPieces(paragraph: string): string[] {
  let words: Set<number> | undefined;
  const pieces: string[] = [];
  let piece: string = "";
  let before: Kind | null = null;
  for (const { segment, index } of GRAPHEMES.segment(paragraph)) {
    const after: Kind = kindOf(segment);
    if (before !== null) {
      const canBreak: boolean =
        before === "dictionary" && after === "dictionary"
          ? (words ??= wordStarts(paragraph)).has(index)
          : mayBreakNonDictionary(before, after);
      if (canBreak) {
        pieces.push(piece);
        piece = "";
      }
    }
    piece += segment;
    before = after;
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
  | "break"
  | "close"
  | "dictionary"
  | "glue"
  | "hyphen"
  | "ideograph"
  | "infix"
  | "letter"
  | "number"
  | "open"
  | "parenthesis"
  | "quote"
  | "small"
  | "space";

function mayBreakNonDictionary(before: Kind, after: Kind): boolean {
  if (after === "space") return false;
  if (before === "break") return true;
  if (before === "glue" || after === "glue")
    return before === "space" && after !== "glue";
  if (
    after === "close" ||
    after === "parenthesis" ||
    after === "infix" ||
    after === "break"
  )
    return false;
  if (before === "open") return false;
  if (before === "space") return true;
  if (before === "quote" || after === "quote") return false;
  if (after === "small" || after === "hyphen") return false;
  if (before === "hyphen") return after !== "number";
  if (
    before === "ideograph" ||
    after === "ideograph" ||
    before === "small" ||
    before === "close"
  )
    return true;
  return false;
}

function kindOf(segment: string): Kind {
  const code: number = segment.charCodeAt(0);
  if (code < 0x80) return ASCII_KINDS[code]!;
  for (let i: number = 0; i < KINDS.length; ++i) {
    const entry = KINDS[i]!;
    if (entry[1].test(segment)) return entry[0];
  }
  return "letter";
}

/** The first pattern that a character meets gives its kind. */
const KINDS: readonly (readonly [Kind, RegExp])[] = [
  ["space", /^[ \t]/u],
  ["break", /^\u200B/u],
  ["glue", /^[\u00A0\u2007\u2011\u202F\u2060\uFEFF]/u],
  ["hyphen", /^[-\u00AD\u2010\u2012-\u2014\u058A]/u],
  ["parenthesis", /^[)\]]/u],
  ["close", /^[!?\u3001\u3002\uFE12\uFF01\uFF0C\uFF0E\uFF1F\uFF61\uFF64]/u],
  ["infix", /^[,.:;/\u060C\u061B]/u],
  ["close", /^\p{Pe}/u],
  ["open", /^[\p{Ps}\u00A1\u00BF]/u],
  ["quote", /^["'\p{Pi}\p{Pf}]/u],
  [
    "small",
    /^[\u3005\u301C\u303B\u3041\u3043\u3045\u3047\u3049\u3063\u3083\u3085\u3087\u308E\u3095\u3096\u309B-\u309E\u30A0\u30A1\u30A3\u30A5\u30A7\u30A9\u30C3\u30E3\u30E5\u30E7\u30EE\u30F5\u30F6\u30FB-\u30FE\u31F0-\u31FF\uFF1A\uFF1B\uFF65\uFF67-\uFF70]/u,
  ],
  ["number", /^\p{Nd}/u],
  [
    "dictionary",
    /^[\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u,
  ],
  [
    "ideograph",
    /^[\p{Ideographic}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Bopomofo}\p{Script=Yi}\p{Extended_Pictographic}\p{Regional_Indicator}\u3000-\u303F\uFF02-\uFF5A]/u,
  ],
];

/** Precomputed ASCII kind table matching {@link KINDS} exactly for `0x00..0x7F`. */
const ASCII_KINDS: readonly Kind[] = Array.from({ length: 128 }, (_, code): Kind => {
  const ch: string = String.fromCharCode(code);
  for (let i: number = 0; i < KINDS.length; ++i) {
    if (KINDS[i]![1].test(ch)) return KINDS[i]![0];
  }
  return "letter";
});

const GRAPHEMES: Intl.Segmenter = new Intl.Segmenter("und", {
  granularity: "grapheme",
});

const WORDS: Intl.Segmenter = new Intl.Segmenter("und", {
  granularity: "word",
});
