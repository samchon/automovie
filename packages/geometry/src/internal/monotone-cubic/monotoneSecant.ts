import { periodicWidth } from "../scalar-arithmetic/scalarArithmetic";

/** Secant of segment `k`. */
export function monotoneSecant(
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  n: number,
  period: number,
  k: number,
): number {
  return (
    (ys[(k + 1) % n]! - ys[k]!) /
    periodicWidth(xs, n, period, k)
  );
}
