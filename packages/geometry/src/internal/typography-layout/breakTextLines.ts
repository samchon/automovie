import type { IAutoMovieLayoutText } from "@automovie/interface";

import { cutTextPieces } from "./cutTextPieces";
import { readTextDirection } from "./readTextDirection";
import { trimTextLine } from "./trimTextLine";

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
      let broken: string | undefined;
      for (const raw of cutTextPieces(paragraph)) {
        // A piece containing only break spaces leaves the last visible
        // ending unchanged. Otherwise the old ending is now internal.
        const piece: string = raw.replace(/\u200B/gu, "");
        const ending: string = trimTextLine(piece);
        const candidate: string = ending === "" ? broken ?? "" : line + ending;
        if (broken !== undefined && !fits({ text: candidate, direction })) {
          lines.push({ text: broken, direction });
          line = piece;
          broken = ending;
        } else {
          line = ending === piece && piece !== "" ? candidate : line + piece;
          broken = candidate;
        }
      }
      lines.push({ text: line, direction });
      return lines;
    });
}
