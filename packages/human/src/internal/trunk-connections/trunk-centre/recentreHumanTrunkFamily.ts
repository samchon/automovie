import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicRecentre,
} from "@automovie/interface";

import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanConicRecentreAxis } from "../../conic/conic-recentre/humanConicRecentreAxis";
import { humanConicRecentreShift } from "../../conic/conic-recentre/humanConicRecentreShift";
import type { IHumanTrunkCentreParams } from "./IHumanTrunkCentreParams";
import type { IHumanTrunkRecentred } from "./IHumanTrunkRecentred";
import { buildHumanTrunkCentreLine } from "./buildHumanTrunkCentreLine";

/**
 * Re-express a conic loft family about a centre line, keeping the lofted world
 * surface invariant (`Derived` exact coordinate-origin shift).
 *
 * @param family Conic loft family to recentre.
 * @param params Injectable parameters used when `origin` is omitted.
 * @param origin Optional precomputed shift line at `family.knots`.
 * @returns Recentred knot values, line, and moved axis.
 */
export function recentreHumanTrunkFamily(
  family: IAutoMovieHumanConicLoft.IFamily,
  params: IHumanTrunkCentreParams,
  origin: IAutoMovieHumanConicRecentre.ILine = buildHumanTrunkCentreLine(
    family,
    params,
  ),
): IHumanTrunkRecentred {
  return {
    line: origin,
    knots: family.knots,
    layout: family.layout,
    values: humanConicRecentreShift(family, origin),
    axis: humanConicRecentreAxis(
      humanConicLoftAxis(family),
      family.knots,
      origin,
    ),
  };
}
