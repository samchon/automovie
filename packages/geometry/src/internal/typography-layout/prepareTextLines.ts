import type { IAutoMovieLayoutText } from "@automovie/interface";

import { FORCED_LINE_BREAK } from "./FORCED_LINE_BREAK";
import { cutTextPieces } from "./cutTextPieces";
import { readTextDirection } from "./readTextDirection";
import { trimTextLine } from "./trimTextLine";

/**
 * Find the places at which a text may break, once for every width it is broken to.
 *
 * The answer breaks at each forced break, and where a line would not fit at the last
 * place its writing allows. A piece that fits nowhere stays whole on a line of its
 * own. Korean breaks at spaces, the tailoring the annex names beside breaking at each
 * syllable, so a quotation mark beside Hangul keeps both neighbours. Currency and
 * percent signs that touch, fullwidth digits, and a digit after a slash stay together.
 *
 * @reference Unicode Standard Annex #14 of Unicode 18, rules LB4 to LB31 without
 *   LB20. The classes come from the general category, the script and listed code
 *   points, and writings without spaces, class SA, from the word segmenter.
 */
export function prepareTextLines(
  text: string,
): (
  fits: (line: IAutoMovieLayoutText.ITextLine) => boolean,
) => IAutoMovieLayoutText.ITextLine[] {
  const paragraphs: readonly IParagraph[] = text
    .split(FORCED_LINE_BREAK)
    .map((paragraph: string): IParagraph => ({
      direction: readTextDirection(paragraph),
      pieces: cutTextPieces(paragraph).map((raw: string): IPiece => {
        const inner: string = raw.replace(/\u200B/gu, "");
        return { inner, ending: trimTextLine(inner) };
      }),
    }));
  return (fits): IAutoMovieLayoutText.ITextLine[] =>
    paragraphs.flatMap(
      ({ direction, pieces }: IParagraph): IAutoMovieLayoutText.ITextLine[] => {
        const lines: IAutoMovieLayoutText.ITextLine[] = [];
        let line: string = "";
        let broken: string | undefined;
        for (const { inner, ending } of pieces) {
          const candidate: string = line + ending;
          if (broken !== undefined && !fits({ text: candidate, direction })) {
            lines.push({ text: broken, direction });
            line = inner;
            broken = ending;
          } else {
            line += inner;
            broken = candidate;
          }
        }
        lines.push({ text: line, direction });
        return lines;
      },
    );
}

interface IParagraph {
  readonly direction: IAutoMovieLayoutText.ITextLine["direction"];
  readonly pieces: readonly IPiece[];
}

/** What a line draws of a piece. */
interface IPiece {
  /** With more of the line after it. */
  readonly inner: string;

  /** At the end of a line that breaks behind it. */
  readonly ending: string;
}
