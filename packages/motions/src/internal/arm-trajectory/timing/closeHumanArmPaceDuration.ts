import { HUMAN_ARM_FRAME_STEP } from "../../../posture/internal/HUMAN_ARM_FRAME_STEP";

/*
 * Close a retimed span on the next admission-frame duration. The new phase
 * grid can land nearer the path's true peak than the old grid did. Give it
 * one frame of time to resample without changing the speed limit.
 * Parameter required: The span demanded by the falling step ratio, in `t`.
 * Returns: The next strictly greater frame duration, in `t`.
 */
export function closeHumanArmPaceDuration(required: number): number {
  return (
    (Math.floor(required / HUMAN_ARM_FRAME_STEP) + 1) * HUMAN_ARM_FRAME_STEP
  );
}
