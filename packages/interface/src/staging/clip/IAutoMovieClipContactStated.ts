import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";

/** Times of a touch that the author knows. */
export interface IAutoMovieClipContactStated {
  /** The variant. */
  readonly type: "stated";

  /** Seconds of the recording, in order and apart. */
  readonly spans: readonly IAutoMovieMotionInterval[];
}
