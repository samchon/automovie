import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";
import type { IHumanReachTrajectoryHold } from "./IHumanReachTrajectoryHold";
import type { IHumanStrokeClock } from "./IHumanStrokeClock";

/*
 * An arm stroke: the trajectory hold over its window, the clock its cycles
 * run on, its events in seconds since the action's start, and the draws
 * read.
 */
export interface IHumanStrokeStroked {
  hold: IHumanReachTrajectoryHold;
  clock: IHumanStrokeClock;
  events: readonly { name: string; seconds: number }[];
  variations: IAutoMovieMotionHumanVariation.IUse[];
}
