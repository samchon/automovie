import type { IAutoMovieMotionHumanObjectLegacyFloorPlacement } from "./IAutoMovieMotionHumanObjectLegacyFloorPlacement";
import type { IAutoMovieMotionHumanObjectLegacyRigidPlacement } from "./IAutoMovieMotionHumanObjectLegacyRigidPlacement";

/**
 * An earlier untagged placement, identified by whether it gives a rigid
 * `position` and `rotation` or a floor `at` and `yaw`.
 */
export type IAutoMovieMotionHumanObjectLegacyPlacement =
  | IAutoMovieMotionHumanObjectLegacyRigidPlacement
  | IAutoMovieMotionHumanObjectLegacyFloorPlacement;
