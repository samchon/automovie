import { cubicHermiteBasis } from "../interpolation/interpolation/cubicHermiteBasis";
import {
  periodicWidth,
  positiveModulo,
} from "../scalar-arithmetic/scalarArithmetic";
import { locateSpan } from "../sorted-search/locateSpan";

/**
 * Evaluate the derivative of the curve at `x`.
 *
 * Without a period, the slope of an end holds at and beyond that end.
 */
export function evaluateMonotoneCubicSlope(
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  slopes: ArrayLike<number>,
  n: number,
  period: number,
  input: number,
): number {
  if (n === 1) return 0;
  const first: number = xs[0]!;
  let x: number = input;
  if (period !== 0) x = positiveModulo(x - first, period) + first;
  else {
    if (x <= first) return slopes[0]!;
    if (x >= xs[n - 1]!) return slopes[n - 1]!;
  }
  const k: number = locateSpan(xs, x, n);
  const l: number = (k + 1) % n;
  const h: number = periodicWidth(xs, n, period, k);
  // The weights of the two values are opposite, so the segment reads their difference.
  const [, leaving, across, arriving]: [number, number, number, number] =
    cubicHermiteBasis((x - xs[k]!) / h, 1);
  return (
    ((ys[l]! - ys[k]!) / h) * across +
    slopes[k]! * leaving +
    slopes[l]! * arriving
  );
}
