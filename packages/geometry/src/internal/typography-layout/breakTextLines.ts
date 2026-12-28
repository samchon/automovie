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
