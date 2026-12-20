import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieMotionPerformance } from "../../motion";

/** A named track occurrence on the performance clock. */
export interface IAutoMovieShotCue extends IAutoMovieMotionPerformance.IBeat {
  readonly type: "cue";
  readonly location: IAutoMovieCompilerLocation;
}
