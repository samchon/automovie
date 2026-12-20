import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

/** Left tangent shared by a cubic span's value and derivative reads. */
export function naturalSplineSpanSlope(
  spline: IAutoMovieNaturalCubicSpline,
  k: number,
  h: number,
): number {
  const { ys, curvatures }: IAutoMovieNaturalCubicSpline = spline;
  return (ys[k + 1]! - ys[k]!) / h -
    (h * (2 * curvatures[k]! + curvatures[k + 1]!)) / 6;
}
