import { createNaturalSpline as internalCreateNaturalSpline } from "../internal/curve-interpolation/createNaturalSpline";
import { prepareMonotonePath as internalPrepareMonotonePath } from "../internal/curve-interpolation/prepareMonotonePath";
import type { ISplineWeights as internalISplineWeights } from "../internal/quadratic-spline/ISplineWeights";
import { readSplineWeights as internalReadSplineWeights } from "../internal/quadratic-spline/readSplineWeights";

/** Shared curve interpolation operations. */
export namespace AutoMovieGeometryCurveInterpolationOperations {
  export const createNaturalSpline = internalCreateNaturalSpline;
  /** A vector-valued monotone cubic through increasing knots, with its rate. */
  export const prepareMonotonePath = internalPrepareMonotonePath;
  export type ISplineWeights = internalISplineWeights;
  /** What a quadratic spline takes of its controls at a parameter, for its value and its rate. */
  export const readSplineWeights = internalReadSplineWeights;
}
