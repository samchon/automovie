import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";

/** Append strictly interior knot stations inside `(low, high)` and return the adjacent span. */
export function pushInteriorKnots(
  knots: IAutoMovieViewOutline.IOutline["knots"],
  low: number,
  high: number,
  out: number[],
): number {
  let lo: number = 0;
  let hi: number = knots.length;
  while (lo < hi) {
    const mid: number = lo + Math.floor((hi - lo) / 2);
    if (knots[mid]!.station <= low) lo = mid + 1;
    else hi = mid;
  }
  for (let i: number = lo; i < knots.length; ++i) {
    const s: number = knots[i]!.station;
    if (s >= high) break;
    out.push(s);
  }
  return Math.max(0, lo - 1);
}
