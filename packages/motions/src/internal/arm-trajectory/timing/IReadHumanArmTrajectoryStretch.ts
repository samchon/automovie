
import type { IProblem as IHumanArmTrajectoryProblem } from "../human-arm-trajectory/IProblem";

/**
 * A problem read on given waypoints' seconds.
 */
export type IReadHumanArmTrajectoryStretch = (
  times: readonly number[],
) => IHumanArmTrajectoryProblem;
