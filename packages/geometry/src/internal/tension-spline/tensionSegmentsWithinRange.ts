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
  const isCubic: boolean = tension < TENSION_CUBIC_BELOW;
  // the sample fractions are shared by every segment, so their hyperbolic weights are too
  const table: number = 7 * n;
  if (isCubic) {
    for (let j: number = 0; j <= TENSION_OVERSHOOT_SAMPLES; ++j)
      scratch[table + j] = 0;
  } else {
    const sinhT: number = Math.sinh(tension);
    for (let j: number = 0; j <= TENSION_OVERSHOOT_SAMPLES; ++j)
      scratch[table + j] =
        Math.sinh((tension * j) / TENSION_OVERSHOOT_SAMPLES) / sinhT;
  }
  const tensionSq: number = tension * tension;
  for (let k: number = 0; k < segments; ++k) {
    const l: number = (k + 1) % n;
    const y0: number = ys[k]!;
    const y1: number = ys[l]!;
    const low: number = y0 < y1 ? y0 : y1;
    const high: number = y0 > y1 ? y0 : y1;
    let variation: number = 0;
    for (let j: number = k - 2; j <= k + 2; ++j) {
      const rise: number = tensionSegmentRise(ys, n, segments, period, j);
      if (rise > variation) variation = rise;
    }
    const allowed: number = TENSION_SPLINE_BOUND * variation;
    const hiBound: number = high + allowed;
    const loBound: number = low - allowed;
    const h: number = periodicWidth(xs, n, period, k);
    const m0: number = m[k]!;
    const m1: number = m[l]!;
    if (isCubic) {
      const scale: number = (h * h) / 6;
      for (let j: number = 1; j < TENSION_OVERSHOOT_SAMPLES; ++j) {
        const t: number = j / TENSION_OVERSHOOT_SAMPLES;
        const r: number = 1 - t;
        const y: number =
          r * y0 +
          t * y1 +
          scale * (m0 * (r * r * r - r) + m1 * (t * t * t - t));
        if (y > hiBound || y < loBound) return false;
      }
    } else {
      const scale: number = (h * h) / tensionSq;
      const y0Adj: number = y0 - m0 * scale;
      const y1Adj: number = y1 - m1 * scale;
      for (let j: number = 1; j < TENSION_OVERSHOOT_SAMPLES; ++j) {
        const t: number = j / TENSION_OVERSHOOT_SAMPLES;
        const r: number = 1 - t;
        // the segment formula of `evaluateTensionSegment`, with the shared weights
        const y: number =
          scale *
            (m0 * scratch[table + TENSION_OVERSHOOT_SAMPLES - j]! +
              m1 * scratch[table + j]!) +
          y0Adj * r +
          y1Adj * t;
        if (y > hiBound || y < loBound) return false;
      }
    }
  }
  return true;
}
