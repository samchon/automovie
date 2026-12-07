import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { binary64TimeGrid } from "../exact-polynomials/solveUnitPolynomialRoots";

/** Bisects the ordered binary64 grid as AutoMovieEngineCanonicalBoundary64 does. */
export function encloseRoot(
  start: number,
  end: number,
  compare: (t: number) => number,
): IAutoMovieMotionInterval {
  if (compare(start) === 0) return { start, end: start };
  if (compare(end) === 0) return { start: end, end };
  const grid = binary64TimeGrid();
  let low: bigint = grid.index(start);
  let high: bigint = grid.index(end);
  while (high - low > 1n) {
    const middle: bigint = (high + low) >> 1n;
    const t: number = grid.time(middle);
    const sign: number = compare(t);
    if (sign === 0) return { start: t, end: t };
    if (sign < 0) {
      low = middle;
      start = t;
    } else {
      high = middle;
      end = t;
    }
  }
  return { start, end };
}
