import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { locateSpan } from "../sorted-search/locateSpan";
import { readNaturalSplineDerivative } from "./readNaturalSplineDerivative";

/** Derive a natural spline's first and second derivatives at an abscissa. */
export function deriveNaturalSpline(
  spline: IAutoMovieNaturalCubicSpline,
  x: number,
): [number, number] {
  return readNaturalSplineDerivative(spline, x, locateSpan(spline.xs, x));
}
