import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { addPositiveModulo } from "../../scalar-arithmetic/scalarArithmetic/addPositiveModulo";
import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { locateSpan } from "../../sorted-search/locateSpan";
import { readCurveSpan } from "./readCurveSpan";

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
  if (Math.abs(offset) === Infinity) throw new RangeError("The sample offset must be finite");
  if (count === 0) return out;
  const { cumulative, length } = c;
  const n: number = c.points.length;
  const start: number = positiveModulo(offset, 1);
  let prevTarget: number = start * length;
  let lo: number = locateSpan(cumulative, prevTarget, n);
  for (let i: number = 0; i < count; ++i) {
    const target: number = addPositiveModulo(i / count, start, 1) * length;
    if (target < prevTarget) lo = 0;
    while (lo + 1 < n && cumulative[lo + 1]! <= target) ++lo;
    prevTarget = target;
    out.push(readCurveSpan(c, lo, target));
  }
  return out;
}
