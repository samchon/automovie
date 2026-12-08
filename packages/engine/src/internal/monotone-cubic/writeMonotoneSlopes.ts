import type { IAutoMovieMonotone } from "@automovie/interface";

import { monotoneSecant } from "./monotoneSecant";

/** Write the slope at each of `n` knots. */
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
    else slopes[k] = before * after <= 0 ? 0 : (before + after) / 2;
  }
  for (let k: number = 0; k < segments; ++k) {
    const l: number = (k + 1) % n;
    const d: number = monotoneSecant(xs, ys, n, period, k);
    if (d === 0) {
      slopes[k] = 0;
      slopes[l] = 0;
      continue;
    }
    const alpha: number = slopes[k]! / d;
    const beta: number = slopes[l]! / d;
    // an end slope against its secant would leave the segment's range
    if (alpha < 0) slopes[k] = 0;
    if (beta < 0) slopes[l] = 0;
    const radius: number = Math.hypot(Math.max(0, alpha), Math.max(0, beta));
    if (radius > 3) {
      const tau: number = 3 / radius;
      slopes[k] = tau * Math.max(0, alpha) * d;
      slopes[l] = tau * Math.max(0, beta) * d;
    }
  }
}
