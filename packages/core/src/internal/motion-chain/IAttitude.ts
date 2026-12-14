import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IGoal } from "./IGoal";

/**
 * One goal solved with an asked attitude.
 */
export type IAttitude = (
  goal: IGoal,
  start: readonly IAutoMovieQuaternion[],
  rotation: IAutoMovieQuaternion,
) => IAutoMovieMotionChain.IReachResult;
