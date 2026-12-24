import {
  periodicWidth,
  positiveModulo,
} from "../scalar-arithmetic/scalarArithmetic";
import { locateSpan } from "../sorted-search/locateSpan";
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
  if (period !== 0) x = positiveModulo(x - first, period) + first;
  else {
    if (x <= first) return ys[0]!;
    if (x >= last) return ys[n - 1]!;
  }
  // The last knot opens the wrap segment.
  const low: number = locateSpan(xs, x, n);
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
