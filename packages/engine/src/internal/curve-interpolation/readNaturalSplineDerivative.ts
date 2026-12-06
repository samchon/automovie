import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

/**
 * Read a natural spline's first and second derivatives at an already located
 * span, the straight end tangent beyond the end knots.
 */
export function readNaturalSplineDerivative(
  spline: IAutoMovieNaturalCubicSpline,
  x: number,
  k: number,
): [number, number] {
  const { xs, ys, curvatures }: IAutoMovieNaturalCubicSpline = spline;
  const n: number = xs.length;
  const h: number = xs[k + 1]! - xs[k]!;
  const t: number = Math.min(h, Math.max(0, x - xs[k]!));
  const slope: number =
    (ys[k + 1]! - ys[k]!) / h -
    (h * (2 * curvatures[k]! + curvatures[k + 1]!)) / 6;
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
