import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { add } from "../../curve/engineCurveMath64/add";
import { scale } from "../../curve/engineCurveMath64/scale";
import { sub } from "../../curve/engineCurveMath64/sub";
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
  const lo: number = locateSpan(c.cumulative, target, c.points.length);
  const width: number = c.cumulative[lo + 1] - c.cumulative[lo];
  const t: number = width > 0 ? (target - c.cumulative[lo]) / width : 0;
  return add(
    c.points[lo],
    scale(sub(c.points[(lo + 1) % c.points.length], c.points[lo]), t),
  );
}
