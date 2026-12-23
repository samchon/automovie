import type { IAutoMovieMotionHumanObject } from "./IAutoMovieMotionHumanObject";

/**
 * An earlier untagged floor placement, read as `IFloorPlacement`.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanObjectLegacyFloorPlacement
  extends IAutoMovieMotionHumanObject.IFloorPlacementFields {
  /** Absent: the supplied `at` and `yaw` identify it. */
  type?: never;
}
