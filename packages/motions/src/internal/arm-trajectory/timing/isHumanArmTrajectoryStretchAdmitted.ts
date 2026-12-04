import {
  HUMAN_ARM_TRAJECTORY_TOLERANCE,
} from "../../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHumanArmTrajectoryStretchSolution } from "./IHumanArmTrajectoryStretchSolution";

/**
 * Whether a solve's played trajectory is admitted on the frame grid.
 * Parameter solved: The solve's end.
 * Returns: Whether its frame-grid reading is within the tolerance.
 */
export function isHumanArmTrajectoryStretchAdmitted(solved: IHumanArmTrajectoryStretchSolution): boolean {
  return (
    solved.played.evaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE
  );
}
