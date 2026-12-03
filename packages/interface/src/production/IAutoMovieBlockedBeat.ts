import type { IAutoMovieBlockedBeatFailure } from "./IAutoMovieBlockedBeatFailure";
import type { IAutoMovieBlockedBeatSuccess } from "./IAutoMovieBlockedBeatSuccess";

/**
 * The result of `blockBeat`: either a validated blocking, the beat's shot plan
 * coherent with the script and the staged world and ready to steer the
 * performance stage, or every contradiction found in it.
 */
export type IAutoMovieBlockedBeat =
  | IAutoMovieBlockedBeatSuccess
  | IAutoMovieBlockedBeatFailure;
