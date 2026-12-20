import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { naturalSplineSpanSlope } from "./naturalSplineSpanSlope";

/**
 * Read a natural spline's first and second derivatives at an already located
 * span, the straight end tangent beyond the end knots.
 */
export function readNaturalSplineDerivative(
  spline: IAutoMovieNaturalCubicSpline,
  x: number,
  k: number,
  h: number = spline.xs[k + 1]! - spline.xs[k]!,
  slope: number = naturalSplineSpanSlope(spline, k, h),
): [number, number] {
  const { xs, curvatures }: IAutoMovieNaturalCubicSpline = spline;
  const n: number = xs.length;
  const t: number = Math.min(h, Math.max(0, x - xs[k]!));
  const inside: boolean = x >= xs[0]! && x <= xs[n - 1]!;
  return [
    slope +
      curvatures[k]! * t +
      ((curvatures[k + 1]! - curvatures[k]!) * t * t) / (2 * h),
    inside
      ? curvatures[k]! + ((curvatures[k + 1]! - curvatures[k]!) * t) / h
      : 0,
  ];
}
