import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { locateSpan } from "../../sorted-search/locateSpan";

/**
 * Sample a closed polyline at evenly spaced phases from an offset.
 *
 * Advances a single span cursor monotonically along `c.cumulative` (wrapping at
 * most once past phase 1) in `O(n + count)` instead of `count` binary searches.
 */
export function sample(
  c: IAutoMovieContourLoftCurves64.ICurve,
  count: number,
  offset: number = 0,
): AutoMovieVector3Tuple[] {
  const out: AutoMovieVector3Tuple[] = [];
  if (!Number.isInteger(count) || count < 0 || count > 0xffffffff)
    throw new RangeError("The sample count must be a valid array length");
  if (!Number.isFinite(offset)) throw new RangeError("The sample offset must be finite");
  if (count === 0) return out;
  // Remove whole turns before adding a step smaller than their last bit.
  offset %= 1;
  const { points, cumulative, length } = c;
  const n: number = points.length;
  let prevTarget: number = positiveModulo(offset, 1) * length;
  let lo: number = locateSpan(cumulative, prevTarget, n);
  for (let i: number = 0; i < count; ++i) {
    const target: number =
      i === 0 ? prevTarget : positiveModulo(i / count + offset, 1) * length;
    if (target < prevTarget) lo = 0;
    while (lo + 1 < n && cumulative[lo + 1]! <= target) ++lo;
    prevTarget = target;
    const start: number = cumulative[lo]!;
    const width: number = cumulative[lo + 1]! - start;
    const t: number = width > 0 ? (target - start) / width : 0;
    const p: AutoMovieVector3Tuple = points[lo]!;
    const q: AutoMovieVector3Tuple = points[lo + 1 === n ? 0 : lo + 1]!;
    out.push([
      p[0] + (q[0] - p[0]) * t,
      p[1] + (q[1] - p[1]) * t,
      p[2] + (q[2] - p[2]) * t,
    ]);
  }
  return out;
}
