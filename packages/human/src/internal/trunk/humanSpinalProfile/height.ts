import { AutoMovieHumanTrunkFeatureProfile } from "../../../generation/AutoMovieHumanTrunkFeatureProfile";

import { DEPTH } from "./DEPTH";
import { RADIUS } from "./RADIUS";
import { PLATEAU } from "./PLATEAU";

export function height(u: number, v: number, half: number): number {
  const across: number = AutoMovieHumanTrunkFeatureProfile.bump(
    Math.abs(u) / RADIUS,
  );
  const along: number = Math.min(
    1,
    PLATEAU * AutoMovieHumanTrunkFeatureProfile.bump(Math.abs(v) / half),
  );

  return -DEPTH * across * along;
}
