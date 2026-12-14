import { AutoMovieCoreMath } from "@automovie/core";

/** A flat-topped bell of unit height. */
export function humanHeadMathBell4(x: number): number {
  return Math.exp(-(AutoMovieCoreMath.pow(x, 4)));
}
