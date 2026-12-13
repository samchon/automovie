import { AutoMovieEngineMath } from "@automovie/engine";

/** A flat-topped bell of unit height. */
export function humanHeadMathBell4(x: number): number {
  return Math.exp(-(AutoMovieEngineMath.pow(x, 4)));
}
