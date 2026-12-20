import { createNaturalSpline as internalCreateNaturalSpline } from "../internal/curve-interpolation/createNaturalSpline";

/** Shared curve interpolation operations. */
export namespace AutoMovieGeometryCurveInterpolationOperations {
  export const createNaturalSpline = internalCreateNaturalSpline;
}
