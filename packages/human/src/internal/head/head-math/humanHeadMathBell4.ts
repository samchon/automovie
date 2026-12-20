import { AutoMovieGeometryMath } from "@automovie/geometry";
/** A flat-topped bell of unit height. */
export function humanHeadMathBell4(x: number): number {
  return Math.exp(-(AutoMovieGeometryMath.pow(x, 4)));
}
