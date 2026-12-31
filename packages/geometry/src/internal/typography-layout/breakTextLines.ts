import type { IAutoMovieLayoutText } from "@automovie/interface";

import { prepareTextLines } from "./prepareTextLines";

/** Break a text into lines once, by the rules of {@link prepareTextLines}. */
export function breakTextLines(
  text: string,
  fits: (line: IAutoMovieLayoutText.ITextLine) => boolean,
): IAutoMovieLayoutText.ITextLine[] {
  return prepareTextLines(text)(fits);
}
