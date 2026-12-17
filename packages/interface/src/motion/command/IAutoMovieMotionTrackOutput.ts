import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";
import type { IAutoMovieMotionTrack } from "./IAutoMovieMotionTrack";

/** The requested track result of one command. */
export interface IAutoMovieMotionTrackOutput {
  /** The result category. */
  readonly type: "track";

  /** Authored use that requested this result. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** Result in the producing law’s original units and failure policy. */
  readonly value: IAutoMovieMotionTrack;
}
