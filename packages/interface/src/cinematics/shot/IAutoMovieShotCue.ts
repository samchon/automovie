import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieMotionBeat } from "../../motion";

/** A named track occurrence on the performance clock. */
export interface IAutoMovieShotCue extends Pick<
  IAutoMovieMotionBeat,
  "track" | "event" | "index" | "offset"
> {
  readonly type: "cue";
  readonly location?: IAutoMovieCompilerLocation;
}
