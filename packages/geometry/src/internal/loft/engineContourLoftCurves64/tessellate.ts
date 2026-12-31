import type { IAutoMovieCubicBezierCurve64 } from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { tessellateContour64 } from "./tessellateContour64";

/**
 * Tessellate a closed cubic Bézier contour into phase-tagged knots.
 *
 * Throws unless the contour is closed, C0-connected and the tolerance positive.
 */
export function tessellate(
  primitive: IAutoMovieCubicBezierCurve64,
  toleranceMm: number,
  maxLeaves?: number,
): IAutoMovieContourLoftCurves64.IKnot[] {
  return tessellateContour64(primitive, toleranceMm, maxLeaves).knots;
}
