import { cubicHermiteBasis as internalCubicHermiteBasis } from "../internal/interpolation/interpolation/cubicHermiteBasis";
import { cubicHermiteValue as internalCubicHermiteValue } from "../internal/interpolation/interpolation/cubicHermiteValue";

/** Shared interpolation operations. */
export namespace AutoMovieGeometryInterpolationOperations {
  export const cubicHermiteBasis = internalCubicHermiteBasis;
  export const cubicHermiteValue = internalCubicHermiteValue;
}
