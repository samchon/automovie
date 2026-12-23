import type { IAutoMovieMotionHumanObjectFloorPlacement } from "./IAutoMovieMotionHumanObjectFloorPlacement";
import type { IAutoMovieMotionHumanObjectRigidPlacement } from "./IAutoMovieMotionHumanObjectRigidPlacement";

/**
 * A tagged placement: a rigid world frame or a floor point and yaw.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export type IAutoMovieMotionHumanObjectPlacementSelection =
  | IAutoMovieMotionHumanObjectRigidPlacement
  | IAutoMovieMotionHumanObjectFloorPlacement;
