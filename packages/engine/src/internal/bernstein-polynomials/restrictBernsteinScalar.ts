import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { restrictBernsteinVector } from "./restrictBernsteinVector";

/**
 * Restrict scalar coefficients while preserving their original chart
 * authority.
 */
export function restrictBernsteinScalar(
  c: readonly number[],
  a: number,
  b: number,
): number[] {
  return restrictBernsteinVector(
    c.map((x: number): AutoMovieVector3Tuple => [x, 0, 0]),
    a,
    b,
  ).map((p: AutoMovieVector3Tuple): number => p[0]);
}
