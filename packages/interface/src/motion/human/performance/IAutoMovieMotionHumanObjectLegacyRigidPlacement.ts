import type { IAutoMovieMotionHumanObject } from "./IAutoMovieMotionHumanObject";

/**
 * An earlier untagged rigid placement, read as `IRigidPlacement`.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanObjectLegacyRigidPlacement
  extends IAutoMovieMotionHumanObject.IRigidPlacementFields {
  /** Absent: the supplied `position` and `rotation` identify it. */
  type?: never;
}
