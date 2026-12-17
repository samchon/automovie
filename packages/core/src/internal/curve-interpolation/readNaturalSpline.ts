import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { locateNaturalSplineSpan } from "./locateNaturalSplineSpan";
import { naturalSplineSpanSlope } from "./naturalSplineSpanSlope";
import { readNaturalSplineDerivative } from "./readNaturalSplineDerivative";
import { readNaturalSplineValue } from "./readNaturalSplineValue";

/** Read a natural spline's value and two derivatives with one span lookup. */
export function readNaturalSpline(
  spline: IAutoMovieNaturalCubicSpline,
  x: number,
  hint?: { span: number },
): [number, number, number] {
  // Neighbouring outlines may use different grids. Verify both knots on
  // this spline, including the rule that an interior knot opens to the right.
  const previous: number = hint?.span ?? -1;
  const k: number =
    previous >= 0 &&
    previous + 1 < spline.xs.length &&
    x >= spline.xs[previous]! &&
    x < spline.xs[previous + 1]!
      ? previous
      : locateNaturalSplineSpan(spline.xs, x);
  if (hint !== undefined) hint.span = k;
  const left: number = spline.xs[k]!;
  const h: number = spline.xs[k + 1]! - left;
  const t: number = x - left;
  // Inside a span all three components use the same offset, slope and
  // curvature difference. Keep the scalar reads' arithmetic order.
  if (t > 0 && t < h) {
    const y: number = spline.ys[k]!;
    const a: number = spline.curvatures[k]!;
    const b: number = spline.curvatures[k + 1]!;
    const delta: number = b - a;
    const slope: number = (spline.ys[k + 1]! - y) / h - (h * (2 * a + b)) / 6;
    return [
      y + t * (slope + t * (a / 2 + (t * delta) / (6 * h))),
      slope + a * t + (delta * t * t) / (2 * h),
      a + (delta * t) / h,
    ];
  }
  // Exact knot values and the two straight end tangents use the boundary rules.
  const slope: number = naturalSplineSpanSlope(spline, k, h);
  const value: number = readNaturalSplineValue(spline, x, k, h, slope);
  const jet: [number, number] = readNaturalSplineDerivative(
    spline,
    x,
    k,
    h,
    slope,
  );
  return [value, jet[0], jet[1]];
}
