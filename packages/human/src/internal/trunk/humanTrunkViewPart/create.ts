import type { IAutoMovieHumanSourceRealization, IAutoMovieHumanTrunkViewPart, IAutoMovieHumanTrunkViews } from "@automovie/interface";
import { AutoMovieHumanSiteViewPart } from "../../../generation/AutoMovieHumanSiteViewPart";

import { define } from "./define";

export function create(
  views: IAutoMovieHumanTrunkViews,
  top?: IAutoMovieHumanTrunkViewPart.ITop,
): IAutoMovieHumanSourceRealization {
  return AutoMovieHumanSiteViewPart.loft(define(views, top));
}
