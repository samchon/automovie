import type { HumanArmTrajectory } from "../../../posture/internal/HumanArmTrajectory";

/**
 * A problem read on given waypoints' seconds.
 */
export type IReadHumanArmTrajectoryStretch = (
  times: readonly number[],
) => HumanArmTrajectory.IProblem;
