import type { IAutoMovieHumanBreastFootprint } from "@automovie/interface";

import { humanTrunkFeatureProfileRho } from "../../trunk/trunk-feature-profile/humanTrunkFeatureProfileRho";
import { HUMAN_BREAST_FOOTPRINT_REACH } from "./HUMAN_BREAST_FOOTPRINT_REACH";
import { HUMAN_BREAST_FOOTPRINT_UPPER } from "./HUMAN_BREAST_FOOTPRINT_UPPER";

/**
 * The footprint.
 *
 * @param lateral The bust point's place off the midline, mm: half the bust span (ISO 8559-1 5.2.3).
 * @param lower The bust point's height over the inframammary fold, mm.
 * @returns The footprint.
 */
export function humanBreastFootprintCreate(
  lateral: number,
  lower: number,
): IAutoMovieHumanBreastFootprint.IFootprint {
  const half: number = HUMAN_BREAST_FOOTPRINT_REACH * lateral;
  const l: number = Math.max(1, lower);
  const upper: number = HUMAN_BREAST_FOOTPRINT_UPPER * l;

  return {
    half,
    lower: l,
    upper,
    rho: (u: number, v: number): number =>
      humanTrunkFeatureProfileRho(u, v, half, l, upper),
  };
}
