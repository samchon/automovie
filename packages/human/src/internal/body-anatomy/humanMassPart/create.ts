import type { IAutoMovieHumanMassPart, IAutoMovieHumanSourceRealization } from "@automovie/interface";
import { AutoMovieHumanSiteViewPart } from "../../../generation/AutoMovieHumanSiteViewPart";

import { define } from "./define";

export function create(
  input: IAutoMovieHumanMassPart.IInput,
): IAutoMovieHumanSourceRealization {
  return AutoMovieHumanSiteViewPart.loft(define(input));
}
