import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { naturalSplineSpanSlope } from "./naturalSplineSpanSlope";

/**
 * Read a natural spline's value at an already located span.
 *
 * Beyond the end knots the curve continues as its straight end tangent.
 */
export function readNaturalSplineValue(
  spline: IAutoMovieNaturalCubicSpline,
  x: number,
  k: number,
  h: number = spline.xs[k + 1]! - spline.xs[k]!,
  slope: number = naturalSplineSpanSlope(spline, k, h),
): number {
  const { xs, ys, curvatures }: IAutoMovieNaturalCubicSpline = spline;
  const t: number = x - xs[k]!;
  if (t < 0) return ys[k]! + t * slope;
  // The last knot closes its span: the cubic read at t = h only rounds to
  // the knot value, which the curve passes through exactly.
  if (t === h) return ys[k + 1]!;
  if (t > h) {
    const end: number =
      slope +
      h * curvatures[k]! +
      (h * (curvatures[k + 1]! - curvatures[k]!)) / 2;
    return ys[k + 1]! + (t - h) * end;
  }
  return (
    ys[k]! +
    t *
      (slope +
        t *
          (curvatures[k]! / 2 +
            (t * (curvatures[k + 1]! - curvatures[k]!)) / (6 * h)))
  );
}
