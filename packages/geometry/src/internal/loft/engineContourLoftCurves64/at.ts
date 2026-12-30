import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { locateSpan } from "../../sorted-search/locateSpan";

/**
 * Read the point at a phase along a closed polyline, by arc length.
 *
 * The phase wraps into `[0, 1)`.
 */
export function at(
  c: IAutoMovieContourLoftCurves64.ICurve,
  phase: number,
): AutoMovieVector3Tuple {
  const target: number = positiveModulo(phase, 1) * c.length;
  const n: number = c.points.length;
  const lo: number = locateSpan(c.cumulative, target, n);
  const start: number = c.cumulative[lo]!;
  const width: number = c.cumulative[lo + 1]! - start;
  const t: number = width > 0 ? (target - start) / width : 0;
  const p: AutoMovieVector3Tuple = c.points[lo]!;
  const q: AutoMovieVector3Tuple = c.points[lo + 1 === n ? 0 : lo + 1]!;
  return [
    p[0] + (q[0] - p[0]) * t,
    p[1] + (q[1] - p[1]) * t,
    p[2] + (q[2] - p[2]) * t,
  ];
}
