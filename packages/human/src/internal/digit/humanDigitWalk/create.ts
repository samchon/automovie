import type { IAutoMovieHumanDigitWalk, IAutoMovieHumanSourceRealization } from "@automovie/interface";
import { AutoMovieHumanSiteViewPart } from "../../../generation/AutoMovieHumanSiteViewPart";

import { define } from "./define";

export function create(
  input: IAutoMovieHumanDigitWalk.IInput,
): IAutoMovieHumanSourceRealization {
  return AutoMovieHumanSiteViewPart.loft(define(input));
}
