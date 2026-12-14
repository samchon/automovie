import type {
  IAutoMovieHumanSourceRealization,
  IAutoMovieHumanTrunkViewPart,
  IAutoMovieHumanTrunkViews,
} from "@automovie/interface";

import { humanSiteViewPartLoft } from "../../calibration/site-view-part/humanSiteViewPartLoft";
import { humanTrunkViewPartDefine } from "./humanTrunkViewPartDefine";

/**
 * Build the trunk base from its views.
 *
 * @param views The perineum and the sites' knots.
 * @param top Optional upper source support. A shared neck restricts the actual part to its regular end; standalone callers can explicitly retain the closure.
 * @returns The part, its loft and the diagnostics; generation keeps going on a null loft, whose diagnostics say why.
 */
export function humanTrunkViewPartCreate(
  views: IAutoMovieHumanTrunkViews,
  top?: IAutoMovieHumanTrunkViewPart.ITop,
): IAutoMovieHumanSourceRealization {
  return humanSiteViewPartLoft(humanTrunkViewPartDefine(views, top));
}
