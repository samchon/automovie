import { AutoMovieHumanTrunkFeatureProfile } from "../../../generation/AutoMovieHumanTrunkFeatureProfile";

import { DEPTH } from "./DEPTH";
import { HALF } from "./HALF";
import { LOWER } from "./LOWER";
import { UPPER } from "./UPPER";

export function height(u: number, v: number): number {
  return -DEPTH * AutoMovieHumanTrunkFeatureProfile.bump(AutoMovieHumanTrunkFeatureProfile.rho(u, v, HALF, LOWER, UPPER));
}
