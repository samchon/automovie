import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

/**
 * A solved natural spline can carry its left tangent per span. Plain
 * structural splines provide only the knot data and use the same formula
 * when evaluated. The prepared arrays form one immutable snapshot.
 */
export interface INaturalSplineSpans extends IAutoMovieNaturalCubicSpline {
  readonly leftTangents?: readonly number[];
}
