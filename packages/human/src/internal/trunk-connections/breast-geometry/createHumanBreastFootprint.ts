import type { IAutoMovieHumanBreastFootprint } from "@automovie/interface";

import { humanTrunkFeatureProfileRho } from "../../trunk/trunk-feature-profile/humanTrunkFeatureProfileRho";
import type { IHumanBreastFootprintParams } from "./IHumanBreastFootprintParams";

/**
 * Construct a piecewise half-ellipse breast footprint on the chest wall from
 * ISO 8559-1 bust-span half-width and bust-to-fold height using injectable
 * footprint ratio parameters.
 *
 * Mathematical basis (`Derived` piecewise half-ellipse radius from `ESTIMATE`
 * aspect ratios):
 * - Lateral semi-axis `half = params.lateralReachRatio * lateralMm` keeps the
 *   medial footprint clear of the sternal midline (`lateralReachRatio <= 1`).
 * - Inferior semi-axis `lower = max(params.minLowerReachMm, lowerMm)` and
 *   superior semi-axis `upper = params.upperToLowerRatio * lower`.
 * - Normalized radius `rho(u, v) = sqrt((u / half)^2 + (v / vertical(v))^2)`
 *   equals 1 along the C1-matched footprint boundary.
 */
export function createHumanBreastFootprint(
  lateralMm: number,
  lowerMm: number,
  params: IHumanBreastFootprintParams,
): IAutoMovieHumanBreastFootprint.IFootprint {
  if (lateralMm <= 0)
    throw new Error("breast footprint lateral half-span must be positive");
  if (params.upperToLowerRatio <= 0)
    throw new Error("breast footprint upperToLowerRatio must be positive");
  if (params.lateralReachRatio <= 0 || params.lateralReachRatio > 1)
    throw new Error("breast footprint lateralReachRatio must lie in (0, 1]");
  if (params.minLowerReachMm <= 0)
    throw new Error("breast footprint minLowerReachMm must be positive");

  const half: number = params.lateralReachRatio * lateralMm;
  const lower: number = Math.max(params.minLowerReachMm, lowerMm);
  const upper: number = params.upperToLowerRatio * lower;

  return {
    half,
    lower,
    upper,
    rho: (u: number, v: number): number =>
      humanTrunkFeatureProfileRho(u, v, half, lower, upper),
  };
}
