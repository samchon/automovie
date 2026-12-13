import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import type { IWalkReachGround } from "../walking-terrain/IWalkReachGround";
import type { IWalkPostureReached } from "./IWalkPostureReached";

/**
 * A leg's goal at its foot as reached.
 */
export type PrepareWalkPostureLegGoal = (
  settled: Pick<IWalkReachGround, "root" | "yaw">,
  foot: IWalkPostureReached,
  outward?: number,
) => IAutoMovieHumanLimbGoal;
