import { MOTION_TRAJECTORY_DEFECT_NODES } from "./MOTION_TRAJECTORY_DEFECT_NODES";
import { motionTrajectoryDefectWeights } from "./motionTrajectoryDefectWeights";

/**
 * Derivative weights of u²(1-u)² and u³(1-u)² at the first node.
 */
export const MOTION_TRAJECTORY_DEFECT_FIRST_WEIGHTS: readonly [number, number] = motionTrajectoryDefectWeights(
  MOTION_TRAJECTORY_DEFECT_NODES[0],
);
