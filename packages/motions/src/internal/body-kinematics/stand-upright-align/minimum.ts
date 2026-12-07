import { AutoMovieEngineMath } from "@automovie/engine";

import { STAND_UPRIGHT_LOW } from "../../locomotion/STAND_UPRIGHT_LOW";

/**
 * The angle of the pure fixed-body cost's low on [lo, hi] degrees, by Brent's
 * method (`bracketedMinimum`), to within `LOW` of it: Brent's stopping rule
 * places its point within about three tolerances of the low, so the tolerance
 * is a third of that.
 */
export function minimum(
  cost: (angle: number) => number,
  lo: number,
  hi: number,
): number {
  return AutoMovieEngineMath.bracketedMinimum(
    cost,
    lo,
    hi,
    STAND_UPRIGHT_LOW / 3,
  ).at;
}
