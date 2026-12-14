import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { locateNaturalSplineSpan } from "./locateNaturalSplineSpan";

/**
 * Read a natural spline's third derivative, constant on each span and zero
 * beyond the end knots.
 */
export function readNaturalSplineJerk(
  spline: IAutoMovieNaturalCubicSpline,
  x: number,
): number {
  const { xs, curvatures }: IAutoMovieNaturalCubicSpline = spline;
  const n: number = xs.length;
  if (x < xs[0]! || x > xs[n - 1]!) return 0;
  const k: number = locateNaturalSplineSpan(xs, x);
  return (curvatures[k + 1]! - curvatures[k]!) / (xs[k + 1]! - xs[k]!);
}
