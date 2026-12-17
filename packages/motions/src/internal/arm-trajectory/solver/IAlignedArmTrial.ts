import type { ISolved } from "../human-arm-trajectory/ISolved";
import type { IHumanArmLaidTrajectoryRead } from "./IHumanArmLaidTrajectoryRead";

/** A single trial solution consumable by the next real placement only. */
export interface IAlignedArmTrial {
  mode: "record" | "check";
  check?: (read: IHumanArmLaidTrajectoryRead, stretches: boolean) => ISolved | undefined;
}
