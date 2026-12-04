import type { IAutoMovieHumanBreastFootprint } from "@automovie/interface";
import { AutoMovieHumanTrunkFeatureProfile } from "../../../generation/AutoMovieHumanTrunkFeatureProfile";

import { UPPER } from "./UPPER";
import { REACH } from "./REACH";

export function create(
  lateral: number,
  lower: number,
): IAutoMovieHumanBreastFootprint.IFootprint {
  const half: number = REACH * lateral;
  const l: number = Math.max(1, lower);
  const upper: number = UPPER * l;

  return {
    half,
    lower: l,
    upper,
    rho: (u: number, v: number): number =>
      AutoMovieHumanTrunkFeatureProfile.rho(u, v, half, l, upper),
  };
}
