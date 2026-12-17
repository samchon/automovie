import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

/**
 * A placed cue track. A refusal keeps the rows before the refused one, or null
 * when there is none.
 */
export type ICueTrackOutcome = IAutoMovieResult<
  readonly IAutoMovieScheduleCue[],
  IAutoMovieMotionError,
  readonly IAutoMovieScheduleCue[] | null
>;
