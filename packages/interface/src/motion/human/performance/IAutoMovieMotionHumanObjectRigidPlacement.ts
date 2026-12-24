import type { IAutoMovieMotionHumanObject } from "./IAutoMovieMotionHumanObject";

/**
 * An object placed by a rigid world transform.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanObjectRigidPlacement
  extends IAutoMovieMotionHumanObject.IRigidPlacementFields {
  /** Discriminant of the rigid world frame. */
  type: "rigid";
}
