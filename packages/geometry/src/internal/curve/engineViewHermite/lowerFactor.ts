import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";

/** Step a factor to the adjacent smaller nonnegative binary64 value. */
export function lowerFactor(factor: number): number {
  return factor === 0
    ? 0
    : AutoMovieGeometryMath.adjacentFloat64(factor, false);
}
