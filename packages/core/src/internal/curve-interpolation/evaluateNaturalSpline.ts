import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { locateNaturalSplineSpan } from "./locateNaturalSplineSpan";
import { readNaturalSplineValue } from "./readNaturalSplineValue";

/** Evaluate a natural spline at an abscissa. */
export function evaluateNaturalSpline(
  spline: IAutoMovieNaturalCubicSpline,
  x: number,
): number {
  const k: number = locateNaturalSplineSpan(spline.xs, x);
  return readNaturalSplineValue(spline, x, k);
}
