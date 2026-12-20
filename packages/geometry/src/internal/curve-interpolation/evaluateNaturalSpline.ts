import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { locateSpan } from "../sorted-search/locateSpan";
import { readNaturalSplineValue } from "./readNaturalSplineValue";

/** Evaluate a natural spline at an abscissa. */
export function evaluateNaturalSpline(
  spline: IAutoMovieNaturalCubicSpline,
  x: number,
): number {
  return readNaturalSplineValue(spline, x, locateSpan(spline.xs, x));
}
