import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

/**
 * A newly placed cue track. A refusal keeps the rows before the refused one,
 * or null when there is none.
 */
export type ICueTrackOutcome = IAutoMovieResult<
  IAutoMovieScheduleCue[],
  IAutoMovieMotionError,
  IAutoMovieScheduleCue[] | null
>;
