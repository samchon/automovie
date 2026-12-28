import type { IAutoMovieLayoutText } from "@automovie/interface";

import { readTextDirection } from "./readTextDirection";

/**
 * Break a text into lines: at each forced break, and where a line would not fit
 * at the last place its writing allows.
 *
 * A piece that fits nowhere stays whole on a line of its own. Korean breaks at
 * spaces, the tailoring the annex names beside breaking at each syllable.
 *
 * @reference Unicode Standard Annex #14, rules LB4 to LB8, LB11 to LB18, LB21,
 *   LB25, LB28 to LB31. The classes come from the general category and the
 *   script, and writings without spaces, class SA, from the word segmenter.
 */
export function breakTextLines(
  text: string,
  fits: (line: IAutoMovieLayoutText.ITextLine) => boolean,
): IAutoMovieLayoutText.ITextLine[] {
  return text
    .split(/\r\n|[\n\r\v\f\u0085\u2028\u2029]/u)
    .flatMap((paragraph: string): IAutoMovieLayoutText.ITextLine[] => {
      const direction: IAutoMovieLayoutText.ITextLine["direction"] = readTextDirection(paragraph);
      const lines: IAutoMovieLayoutText.ITextLine[] = [];
      let line: string = "";
      for (const piece of cutTextPieces(paragraph)) {
        const longer: string = line + piece;
        if (line !== "" && !fits({ text: trimTextLine(longer), direction })) {
          lines.push({ text: trimTextLine(line), direction });
          line = piece;
        } else line = longer;
      }
      lines.push({ text: line.replace(/\u200B/gu, ""), direction });
      return lines;
    });
}

/** What a broken line draws: no spaces at its end, and a soft hyphen shown. */
export function trimTextLine(line: string): string {
  return line.replace(/[ \t\u200B]+$/u, "").replace(/\u00AD$/u, "\u2010").replace(
    /\u200B/gu,
    "",
  );
}

/** Cut a paragraph into the pieces no line may part. */
export function cutTextPieces(paragraph: string): string[] {
  const words: Set<number> = new Set(
    [...WORDS.segment(paragraph)].map(
      ({ index }: Intl.SegmentData): number => index,
    ),
  );
  const pieces: string[] = [];
  let piece: string = "";
  let before: Kind | null = null;
  for (const { segment, index } of GRAPHEMES.segment(paragraph)) {
    const after: Kind = kindOf(segment);
    if (before !== null && mayBreak(before, after, words.has(index))) {
      pieces.push(piece);
      piece = "";
    }
    piece += segment;
    before = after;
  }
  if (piece !== "") pieces.push(piece);
  return pieces;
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

function mayBreak(before: Kind, after: Kind, word: boolean): boolean {
  if (after === "space") return false;
  if (before === "break") return true;
  if (before === "glue" || after === "glue")
    return before === "space" &&
    after !== "glue";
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
  if (before === "dictionary" && after === "dictionary") return word;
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
  return KINDS.find(([, pattern]: readonly [Kind, RegExp]): boolean => pattern.test(segment))?.[0] ??
    "letter";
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

const GRAPHEMES: Intl.Segmenter = new Intl.Segmenter("und", {
  granularity: "grapheme",
});

const WORDS: Intl.Segmenter = new Intl.Segmenter("und", {
  granularity: "word",
});
