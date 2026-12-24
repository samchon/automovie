import { periodicWidth } from "../scalar-arithmetic/scalarArithmetic";
import { TENSION_SPLINE_BOUND } from "./TENSION_SPLINE_BOUND";
import { evaluateTensionSegment } from "./evaluateTensionSegment";
import { tensionSegmentRise } from "./tensionSegmentRise";
import { tensionSegmentTurns } from "./tensionSegmentTurns";

/** Whether every segment stays within its allowed knot range, by its own highest and lowest points. */
export function tensionSegmentsWithinRange(
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  m: { readonly [index: number]: number },
  n: number,
  period: number,
  tension: number,
): boolean {
  const segments: number = period === 0 ? n - 1 : n;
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
    for (const t of tensionSegmentTurns(h, y1 - y0, m[k]!, m[l]!, tension)) {
      const y: number = evaluateTensionSegment(
        xs,
        ys,
        m,
        n,
        period,
        tension,
        k,
        t,
      );
      if (y > hiBound || y < loBound) return false;
    }
  }
  return true;
}
