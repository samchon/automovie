import type { IAutoMovieHumanSourceRealization, IAutoMovieHumanToePart } from "@automovie/interface";
import { AutoMovieHumanSiteViewPart } from "../../../generation/AutoMovieHumanSiteViewPart";

import { define } from "./define";

export function create(
  input: IAutoMovieHumanToePart.IInput,
): IAutoMovieHumanSourceRealization {
  return AutoMovieHumanSiteViewPart.loft(define(input));
}
