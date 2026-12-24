import { sinhBinary64 } from "../binary64/binary64Operations/sinhBinary64";
import { periodicWidth } from "../scalar-arithmetic/scalarArithmetic";
import { TENSION_CUBIC_BELOW } from "./TENSION_CUBIC_BELOW";

/** Read the spline on segment `k` at its own parameter `t`. */
export function evaluateTensionSegment(
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  m: { readonly [index: number]: number },
  n: number,
  period: number,
  tension: number,
  k: number,
  t: number,
): number {
  const l: number = (k + 1) % n;
  const h: number = periodicWidth(xs, n, period, k);
  const y0: number = ys[k]!;
  const y1: number = ys[l]!;
  const m0: number = m[k]!;
  const m1: number = m[l]!;
  if (tension < TENSION_CUBIC_BELOW) {
    const r: number = 1 - t;
    return (
      r * y0 +
      t * y1 +
      ((h * h) / 6) * (m0 * (r * r * r - r) + m1 * (t * t * t - t))
    );
  }
  const scale: number = (h * h) / (tension * tension);
  return (
    (scale *
      (m0 * sinhBinary64(tension * (1 - t)) + m1 * sinhBinary64(tension * t))) /
      sinhBinary64(tension) +
    (y0 - m0 * scale) * (1 - t) +
    (y1 - m1 * scale) * t
  );
}
