import type { IAutoMovieMotionOutput } from "@automovie/interface";

import type { IMotionTask } from "./IMotionTask";

/** A public output list or the single scalar port requested by a caller. */
export interface IMotionTaskResult {
  readonly outputs: readonly IAutoMovieMotionOutput[];
  readonly scalar?: number;
  readonly resume?: () => IMotionTask;
}
