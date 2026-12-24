import { prepareValidatePose as validate } from "../internal/pose-admission/prepareValidatePose";
import { chooseViewpoints as choose } from "../internal/viewpoint-choice/chooseViewpoints";

/** Geometric primitives for admitted shot measurements. */
export namespace AutoMovieGeometryObservationOperations {
  export const prepareValidatePose = validate;

  /**
   * Choose views until every surface of a scene is read from a useful distance
   * and angle: a room of any plan, a doll's house, a hangar or a single object.
   * Returns the views, the area they read and each place that no tried eye reads.
   */
  export const chooseViewpoints = choose;
}
