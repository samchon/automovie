import { cubicHermiteValue } from "../interpolation/interpolation/cubicHermiteValue";
import { periodicWidth } from "../scalar-arithmetic/scalarArithmetic";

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
  if (period !== 0) x = ((((x - first) % period) + period) % period) + first;
  else {
    if (x <= first) return ys[0]!;
    if (x >= last) return ys[n - 1]!;
  }
  // the segment holding x: the last knot not above it, or the wrap segment
  let low: number = 0;
  let high: number = n - 1;
  if (x >= last) low = n - 1;
  else
    while (high - low > 1) {
      const middle: number = (low + high) >> 1;
      if (xs[middle]! <= x) low = middle;
      else high = middle;
    }
  const k: number = low;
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
