import type { IAutoMovieHumanHeadNeckCurves } from "@automovie/interface";

import { define } from "./define";
import { close } from "./close";

export function of(
  input: IAutoMovieHumanHeadNeckCurves.IInputs,
  work?: IAutoMovieHumanHeadNeckCurves.IWork,
): IAutoMovieHumanHeadNeckCurves.IOutput {
  return close(define(input, work), work);
}
