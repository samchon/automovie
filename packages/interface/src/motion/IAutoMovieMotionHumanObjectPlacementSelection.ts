import type { IAutoMovieMotionHumanObjectFloorPlacement } from "./IAutoMovieMotionHumanObjectFloorPlacement";
import type { IAutoMovieMotionHumanObjectRigidPlacement } from "./IAutoMovieMotionHumanObjectRigidPlacement";

/** A tagged placement: a rigid world frame or a floor point and yaw. */
export type IAutoMovieMotionHumanObjectPlacementSelection =
  | IAutoMovieMotionHumanObjectRigidPlacement
  | IAutoMovieMotionHumanObjectFloorPlacement;
