import { periodicWidth } from "../scalar-arithmetic/scalarArithmetic";
import type { IWithinScratch } from "./IWithinScratch";
import { TENSION_CUBIC_BELOW } from "./TENSION_CUBIC_BELOW";
import { TENSION_OVERSHOOT_SAMPLES } from "./TENSION_OVERSHOOT_SAMPLES";
import { TENSION_SPLINE_BOUND } from "./TENSION_SPLINE_BOUND";
import { tensionSegmentRise } from "./tensionSegmentRise";

/** Whether every segment's samples stay within its allowed knot range. */
export function tensionSegmentsWithinRange(
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  m: { readonly [index: number]: number },
  n: number,
  period: number,
  tension: number,
  scratch: IWithinScratch,
): boolean {
  const segments: number = period === 0 ? n - 1 : n;
  // the sample fractions are shared by every segment, so their hyperbolic weights are too
  const table: number = 7 * n;
  for (let j: number = 0; j <= TENSION_OVERSHOOT_SAMPLES; ++j)
    scratch[table + j] =
      tension < TENSION_CUBIC_BELOW
        ? 0
        : Math.sinh((tension * j) / TENSION_OVERSHOOT_SAMPLES) / Math.sinh(tension);
  for (let k: number = 0; k < segments; ++k) {
    const l: number = (k + 1) % n;
    const low: number = Math.min(ys[k]!, ys[l]!);
    const high: number = Math.max(ys[k]!, ys[l]!);
    let variation: number = 0;
    for (let j: number = k - 2; j <= k + 2; ++j)
      variation =
        Math.max(variation, tensionSegmentRise(ys, n, segments, period, j));
    const allowed: number = TENSION_SPLINE_BOUND * variation;
    const h: number = periodicWidth(xs, n, period, k);
    const scale: number =
      tension < TENSION_CUBIC_BELOW
        ? (h * h) / 6
        : (h * h) / (tension * tension);
    for (let j: number = 1; j < TENSION_OVERSHOOT_SAMPLES; ++j) {
      const t: number = j / TENSION_OVERSHOOT_SAMPLES;
      const r: number = 1 - t;
      // the segment formula of `evaluateTensionSegment`, with the shared weights
      const y: number =
        tension < TENSION_CUBIC_BELOW
          ? r * ys[k]! +
            t * ys[l]! +
            scale * (m[k]! * (r * r * r - r) + m[l]! * (t * t * t - t))
          : scale *
              (m[k]! * scratch[table + TENSION_OVERSHOOT_SAMPLES - j]! +
                m[l]! * scratch[table + j]!) +
            (ys[k]! - m[k]! * scale) * r +
            (ys[l]! - m[l]! * scale) * t;
      if (y > high + allowed || y < low - allowed) return false;
    }
  }
  return true;
}
