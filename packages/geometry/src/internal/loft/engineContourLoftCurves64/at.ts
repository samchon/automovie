import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { locateSpan } from "../../sorted-search/locateSpan";
import { readCurveSpan } from "./readCurveSpan";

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
  return readCurveSpan(c, locateSpan(c.cumulative, target, c.points.length), target);
}
