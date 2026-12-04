import type { IAutoMovieHumanHeadLayout, IAutoMovieHumanHeadNeckLayout } from "@automovie/interface";

import { define } from "./define";
import { close } from "./close";

export function create(
  input: IAutoMovieHumanHeadLayout,
  bottom: number | undefined,
  spacing: number,
  tragion?: number,
): IAutoMovieHumanHeadNeckLayout.IOutput {
  return close(define(input, bottom, spacing, tragion));
}
