import { prepareValidatePose as validate } from "../internal/pose-admission/prepareValidatePose";
import { clipAxisAlignedInterval as clip } from "../internal/segment-geometry/clipAxisAlignedInterval";
import { prepareReachPose as reach } from "../internal/two-bone-reach/prepareReachPose";

/** Geometric primitives for admitted shot measurements. */
export namespace AutoMovieGeometryObservationOperations {
  export const prepareValidatePose = validate;
  export const prepareReachPose = reach;
  export const clipAxisAlignedInterval = clip;
}
