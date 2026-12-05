
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";

/**
 * What a trajectory's timing reads: its instants, its arms' frames and setups,
 * its coordinate ranges and the law's own pace.
 */
export type IHumanArmTrajectoryRetimePath = Pick<
  IHumanArmTrajectoryModelContext,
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
