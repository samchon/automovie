import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import type { IWalkPostureReached } from "./IWalkPostureReached";
import type { IWalkReachGround } from "../walking-terrain/IWalkReachGround";

/**
 * A leg's goal at its foot as reached.
 */
export type PrepareWalkPostureLegGoal = (
  settled: Pick<IWalkReachGround, "root" | "yaw">,
  foot: IWalkPostureReached,
) => IAutoMovieHumanLimbGoal;
