import type { INaturalSplineSpans } from "./INaturalSplineSpans";

/** Left tangent shared by a cubic span's value and derivative reads. */
export function naturalSplineSpanSlope(
  spline: INaturalSplineSpans,
  k: number,
  h: number,
): number {
  const prepared: number | undefined = spline.leftTangents?.[k];
  if (prepared !== undefined) return prepared;
  const { ys, curvatures }: INaturalSplineSpans = spline;
  return (ys[k + 1]! - ys[k]!) / h -
    (h * (2 * curvatures[k]! + curvatures[k + 1]!)) / 6;
}
