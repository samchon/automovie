import {
  HUMAN_ARM_TRAJECTORY_TOLERANCE,
} from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHumanArmTrajectoryStretchSolution } from "./IHumanArmTrajectoryStretchSolution";

/**
 * Whether a solve's played trajectory is admitted on the frame grid.
 *
 * @param solved The solve's end.
 * @returns Whether its frame-grid reading is within the tolerance.
 */
export function isHumanArmTrajectoryStretchAdmitted(
  solved: IHumanArmTrajectoryStretchSolution,
): boolean {
  return (
    solved.played.evaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE
  );
}
