import type { IAutoMovieHumanFootPart, IAutoMovieHumanSourceRealization } from "@automovie/interface";
import { AutoMovieHumanSiteViewPart } from "../../../generation/AutoMovieHumanSiteViewPart";

import { define } from "./define";

export function create(
  input: IAutoMovieHumanFootPart.IInput,
): IAutoMovieHumanSourceRealization {
  return AutoMovieHumanSiteViewPart.loft(define(input));
}
