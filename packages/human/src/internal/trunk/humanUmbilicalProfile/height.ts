import { AutoMovieHumanTrunkFeatureProfile } from "../../../generation/AutoMovieHumanTrunkFeatureProfile";

import { DEPTH } from "./DEPTH";

export function height(rho: number): number {
  return -DEPTH * AutoMovieHumanTrunkFeatureProfile.bump(rho);
}
