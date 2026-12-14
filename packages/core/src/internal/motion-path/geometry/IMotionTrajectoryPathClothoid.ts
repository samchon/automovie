import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";
import type { IMotionTrajectoryPathPiece } from "./IMotionTrajectoryPathPiece";

/**
 * A clothoid row: its curvature law and its pieces, each with its start
 * placed when the row was laid.
 */
export interface IMotionTrajectoryPathClothoid extends IMotionTrajectoryPathCurve {
  type: "clothoid";

  /** The pieces, each at most half a radian of heading change. */
  pieces: readonly IMotionTrajectoryPathPiece[];
}
