import { SPLINE_GAP_SHARE } from "./SPLINE_GAP_SHARE";

/** Least station gap of a spline over a station list. */
export function splineGap(values: readonly number[]): number {
  const first: number = values[0]!;
  const last: number = values[values.length - 1]!;
  const span: number = Math.abs(last - first);
  // The required fraction may still fit when the full span overflows.
  return span === Infinity
    ? Math.abs(SPLINE_GAP_SHARE * last - SPLINE_GAP_SHARE * first)
    : SPLINE_GAP_SHARE * span;
}
