import type { IMotionTrajectoryPathLeg } from "../geometry/IMotionTrajectoryPathLeg";

/** One leg with its speed mark, its stretch of the profile and its curvature. */
export interface IMotionTrajectoryWalkedLeg {
  row: IMotionTrajectoryPathLeg;
  mark: number | undefined;
  stretch: number | undefined;
  curvature: number;
}
