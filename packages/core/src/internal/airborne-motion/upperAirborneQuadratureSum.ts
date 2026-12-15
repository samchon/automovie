import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";

/**
 * Enclose an exact sum of two nonnegative bounds, widening only a
 * downward-rounded result.
 */
export function upperAirborneQuadratureSum(a: number, b: number): number {
  if (a === 0) return b;
  if (b === 0) return a;
  const sum: number = a + b;
  const back: number = sum - a;
  const lost: number = a - (sum - back) + (b - back);
  return lost > 0
    ? sum === Number.MAX_VALUE
      ? Infinity
      : AutoMovieCoreMath.adjacentFloat64(sum, true)
    : sum;
}
