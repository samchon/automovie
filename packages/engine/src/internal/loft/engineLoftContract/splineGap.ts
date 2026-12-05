import { SPLINE_GAP_SHARE } from "./SPLINE_GAP_SHARE";

/** Least station gap of a spline over a station list. */
export function splineGap(values: readonly number[]): number {
  return SPLINE_GAP_SHARE * Math.abs(values[values.length - 1]! - values[0]!);
}
