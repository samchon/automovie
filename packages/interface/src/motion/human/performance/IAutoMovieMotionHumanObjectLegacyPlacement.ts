import type { IAutoMovieMotionHumanObjectLegacyFloorPlacement } from "./IAutoMovieMotionHumanObjectLegacyFloorPlacement";
import type { IAutoMovieMotionHumanObjectLegacyRigidPlacement } from "./IAutoMovieMotionHumanObjectLegacyRigidPlacement";

/**
 * An earlier untagged placement, identified by whether it gives a rigid
 * `position` and `rotation` or a floor `at` and `yaw`.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export type IAutoMovieMotionHumanObjectLegacyPlacement =
  | IAutoMovieMotionHumanObjectLegacyRigidPlacement
  | IAutoMovieMotionHumanObjectLegacyFloorPlacement;
