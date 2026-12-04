import type { HumanArmTrajectoryModel } from "../../../posture/internal/HumanArmTrajectoryModel";

/**
 * What a trajectory's timing reads: its instants, its arms' frames and setups,
 * its coordinate ranges and the law's own pace.
 */
export type IHumanArmTrajectoryRetimePath = Pick<
  HumanArmTrajectoryModel.IContext,
  | "times"
  | "n"
  | "open"
  | "free"
  | "bounds"
  | "rest"
  | "back"
  | "frames"
  | "setups"
  | "speed"
>;
