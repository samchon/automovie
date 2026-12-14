import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

/**
 * Read a natural spline's value at an already located span.
 *
 * Beyond the end knots the curve continues as its straight end tangent.
 */
export function readNaturalSplineValue(
  spline: IAutoMovieNaturalCubicSpline,
  x: number,
  k: number,
): number {
  const { xs, ys, curvatures }: IAutoMovieNaturalCubicSpline = spline;
  const h: number = xs[k + 1]! - xs[k]!;
  const t: number = x - xs[k]!;
  const slope: number =
    (ys[k + 1]! - ys[k]!) / h -
    (h * (2 * curvatures[k]! + curvatures[k + 1]!)) / 6;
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
