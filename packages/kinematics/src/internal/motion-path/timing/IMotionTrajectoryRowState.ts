import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import type { IMotionTrajectoryJerkState } from "./IMotionTrajectoryJerkState";

/** One row's first distance and its state reader. */
export interface IMotionTrajectoryRowState {
  from: number;
  state: (
    sample: IMotionTrajectoryJerkState,
  ) => IAutoMovieMotionTrajectory.IState;
}
