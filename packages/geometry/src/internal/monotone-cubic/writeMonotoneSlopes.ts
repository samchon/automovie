import type { IAutoMovieMonotone } from "@automovie/interface";

import { monotoneSecant } from "./monotoneSecant";

/**
 * Write the slope at each of `n` knots: the mean of the secants beside it, at most three times the flatter of them, and
 * 0 where they turn. An end has its own secant.
 *
 * No slope asks for another one, so a curve read from its other end is the same curve.
 *
 * @reference [Monotone piecewise cubic interpolation](https://doi.org/10.1137/0717021): slopes of the sign of a secant and at most three times it keep the cubic from turning
 */
export function writeMonotoneSlopes(
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  n: number,
  period: number,
  slopes: IAutoMovieMonotone.ISlopeSlopes,
): void {
  if (n < 2) {
    if (n === 1) slopes[0] = 0;
    return;
  }
  const segments: number = period === 0 ? n - 1 : n;
  for (let k: number = 0; k < n; ++k) {
    const before: number | undefined =
      k > 0
        ? monotoneSecant(xs, ys, n, period, k - 1)
        : period !== 0
          ? monotoneSecant(xs, ys, n, period, segments - 1)
          : undefined;
    const after: number | undefined =
      k < segments ? monotoneSecant(xs, ys, n, period, k) : undefined;
    if (before === undefined) slopes[k] = after!;
    else if (after === undefined) slopes[k] = before;
    else
      slopes[k] = before > 0 !== after > 0 || before === 0 || after === 0
        ? 0
        : Math.sign(before) * Math.min(
            Math.abs(before + after) / 2,
            3 * Math.abs(before),
            3 * Math.abs(after),
          );
  }
}
