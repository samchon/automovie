import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

import type { Distance } from "./Distance";

/** A planted foot with a distance reader for its own support outline. */
export interface IStaggerDorsalPlant extends IAutoMovieMotionHumanWalkFoot.IScheduled {
  swing?: never;
  distance: Distance;
}
