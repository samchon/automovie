import { MOTION_TRAJECTORY_DEFECT_NODES } from "./MOTION_TRAJECTORY_DEFECT_NODES";
import { motionTrajectoryDefectWeights } from "./motionTrajectoryDefectWeights";

/**
 * The same derivative weights at the second node.
 */
export const MOTION_TRAJECTORY_DEFECT_SECOND_WEIGHTS: readonly [number, number] = motionTrajectoryDefectWeights(
  MOTION_TRAJECTORY_DEFECT_NODES[1],
);
