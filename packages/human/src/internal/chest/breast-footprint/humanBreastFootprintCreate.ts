import type { IAutoMovieHumanBreastFootprint } from "@automovie/interface";

import { humanTrunkFeatureProfileRho } from "../../trunk/trunk-feature-profile/humanTrunkFeatureProfileRho";
import { HUMAN_BREAST_FOOTPRINT_REACH } from "./HUMAN_BREAST_FOOTPRINT_REACH";
import { HUMAN_BREAST_FOOTPRINT_UPPER } from "./HUMAN_BREAST_FOOTPRINT_UPPER";

/**
 * Construct a breast footprint on the chest wall from the bust point's distance
 * to the midline and its height above the fold.
 *
 * Two half-ellipses share the lateral half-width, which stays clear of the
 * midline. The lower reach spans at least one millimetre, and the upper reach
 * is a fixed ratio of it. `rho` equals 1 along the outline.
 */
export function humanBreastFootprintCreate(
  lateral: number,
  lower: number,
): IAutoMovieHumanBreastFootprint.IFootprint {
  if (lateral <= 0)
    throw new Error("breast footprint lateral half-span must be positive");
  const half: number = HUMAN_BREAST_FOOTPRINT_REACH * lateral;
  const below: number = Math.max(1, lower);
  const above: number = HUMAN_BREAST_FOOTPRINT_UPPER * below;
  return {
    half,
    lower: below,
    upper: above,
    rho: (u: number, v: number): number =>
      humanTrunkFeatureProfileRho(u, v, half, below, above),
  };
}
