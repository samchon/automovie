import type { IAutoMovieMotionHumanObject } from "./IAutoMovieMotionHumanObject";

/**
 * An object stood on a floor point with a yaw.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanObjectFloorPlacement
  extends IAutoMovieMotionHumanObject.IFloorPlacementFields {
  /** Discriminant of the floor placement. */
  type: "floor";
}
