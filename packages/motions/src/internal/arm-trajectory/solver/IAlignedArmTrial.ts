import type { ISolved } from "../human-arm-trajectory/ISolved";
import type { IHumanArmLaidTrajectoryRead } from "./IHumanArmLaidTrajectoryRead";

/** One arm group's successive refinements for the next placement only. */
export interface IAlignedArmTrial {
  mode: "record" | "check" | "discard";
  group?: string;
  checks?: ((
    read: IHumanArmLaidTrajectoryRead,
    stretches: boolean,
  ) => ISolved | undefined)[];
}
