import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { locateNaturalSplineSpan } from "./locateNaturalSplineSpan";
import { readNaturalSplineDerivative } from "./readNaturalSplineDerivative";

/** Derive a natural spline's first and second derivatives at an abscissa. */
export function deriveNaturalSpline(
  spline: IAutoMovieNaturalCubicSpline,
  x: number,
): [number, number] {
  const k: number = locateNaturalSplineSpan(spline.xs, x);
  return readNaturalSplineDerivative(spline, x, k);
}
