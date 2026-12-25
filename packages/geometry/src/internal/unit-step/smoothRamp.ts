import { cosineEase } from "./cosineEase";

/**
 * C1 cosine ramp from `0` to `1` over `[rampStart, rampStart + rampWidth]`.
 *
 * @reference [GNM](https://github.com/google/GNM): the ramp,
 * `gnm/prediction/fitter/math.py:295-315` at 786bc242b0c3 (Apache-2.0)
 */
export function smoothRamp(
  value: number,
  rampStart: number,
  rampWidth: number,
): number {
  if (rampWidth <= 0) return value >= rampStart ? 1 : 0;
  return cosineEase((value - rampStart) / rampWidth);
}
