import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/** Step a factor to the adjacent smaller nonnegative binary64 value. */
export function lowerFactor(factor: number): number {
  return factor === 0
    ? 0
    : AutoMovieEngineMath.adjacentFloat64(factor, false);
}
