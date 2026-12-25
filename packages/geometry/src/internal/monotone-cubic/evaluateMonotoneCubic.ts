import { cubicHermiteValue } from "../interpolation/interpolation/cubicHermiteValue";
import {
  periodicWidth,
  positiveModulo,
} from "../scalar-arithmetic/scalarArithmetic";
import { locateSpan } from "../sorted-search/locateSpan";

/** Evaluate the curve at `x`. */
export function evaluateMonotoneCubic(
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  slopes: ArrayLike<number>,
  n: number,
  period: number,
  input: number,
): number {
  if (n === 1) return ys[0]!;
  const first: number = xs[0]!;
  const last: number = xs[n - 1]!;
  let x: number = input;
  if (period !== 0) x = positiveModulo(x - first, period) + first;
  else {
    if (x <= first) return ys[0]!;
    if (x >= last) return ys[n - 1]!;
  }
  // the segment holding x: the last knot not above it, or the wrap segment
  const k: number = locateSpan(xs, x, n);
  const l: number = (k + 1) % n;
  const h: number = periodicWidth(xs, n, period, k);
  return cubicHermiteValue(
    ys[k]!,
    slopes[k]!,
    ys[l]!,
    slopes[l]!,
    h,
    (x - xs[k]!) / h,
  );
}
