import { cosineEase } from "./cosineEase";

/**
 * C1 cosine ramp from `0` to `1` over `[rampStart, rampStart + rampWidth]`.
 *
 * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
 * `gnm/prediction/fitter/math.py:295-315`.
 */
export function smoothRamp(
  value: number,
  rampStart: number,
  rampWidth: number,
): number {
  if (rampWidth <= 0) return value >= rampStart ? 1 : 0;
  return cosineEase((value - rampStart) / rampWidth);
}
