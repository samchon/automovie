import { periodicWidth } from "../scalar-arithmetic/scalarArithmetic";
import { evaluateTensionSegment } from "./evaluateTensionSegment";

/** Evaluate the spline at `x`. */
export function evaluateTensionSpline(
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  m: ArrayLike<number>,
  n: number,
  period: number,
  tension: number,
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
  let low: number = 0;
  let high: number = n - 1;
  if (x >= last) low = n - 1;
  else
    while (high - low > 1) {
      const middle: number = (low + high) >> 1;
      if (xs[middle]! <= x) low = middle;
      else high = middle;
    }
  return evaluateTensionSegment(
    xs,
    ys,
    m,
    n,
    period,
    tension,
    low,
    (x - xs[low]!) / periodicWidth(xs, n, period, low),
  );
}
