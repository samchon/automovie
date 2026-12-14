import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { locateNaturalSplineSpan } from "./locateNaturalSplineSpan";
import { readNaturalSplineDerivative } from "./readNaturalSplineDerivative";
import { readNaturalSplineValue } from "./readNaturalSplineValue";

/** Read a natural spline's value and two derivatives with one span lookup. */
export function readNaturalSpline(
  spline: IAutoMovieNaturalCubicSpline,
  x: number,
): [number, number, number] {
  const k: number = locateNaturalSplineSpan(spline.xs, x);
  const value: number = readNaturalSplineValue(spline, x, k);
  const jet: [number, number] = readNaturalSplineDerivative(spline, x, k);
  return [value, jet[0], jet[1]];
}
