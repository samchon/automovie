import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IGoal } from "./IGoal";

/**
 * One goal solved from the articulations it starts at.
 */
export type ISolve = (
  goal: IGoal,
  start: readonly IAutoMovieQuaternion[],
) => IAutoMovieMotionChain.IReachResult;
