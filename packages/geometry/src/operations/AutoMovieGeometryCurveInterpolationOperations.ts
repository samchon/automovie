import { createNaturalSpline as internalCreateNaturalSpline } from "../internal/curve-interpolation/createNaturalSpline";
import { prepareMonotonePath as internalPrepareMonotonePath } from "../internal/curve-interpolation/prepareMonotonePath";

/** Shared curve interpolation operations. */
export namespace AutoMovieGeometryCurveInterpolationOperations {
  export const createNaturalSpline = internalCreateNaturalSpline;
  /** A vector-valued monotone cubic through increasing knots, with its rate. */
  export const prepareMonotonePath = internalPrepareMonotonePath;
}
