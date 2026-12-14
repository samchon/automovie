import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";

/** A clothoid row's curvature law, laid before its pieces are placed. */
export interface IMotionTrajectoryPathLaidCurve extends IMotionTrajectoryPathCurve {
  type: "clothoid";
}
