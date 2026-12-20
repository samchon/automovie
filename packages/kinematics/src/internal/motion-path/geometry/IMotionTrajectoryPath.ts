import type { IMotionTrajectoryPathJoin } from "./IMotionTrajectoryPathJoin";
import type { IMotionTrajectoryPathLeg } from "./IMotionTrajectoryPathLeg";
import type { IMotionTrajectoryPathRow } from "./IMotionTrajectoryPathRow";

/**
 * A trajectory's laid path: its rows, each leg's stretch, the joins where
 * curvature jumps and its whole length along the path, metres.
 */
export interface IMotionTrajectoryPath {
  rows: IMotionTrajectoryPathRow[];
  legs: IMotionTrajectoryPathLeg[];
  joins: IMotionTrajectoryPathJoin[];
  length: number;
}
