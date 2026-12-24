import type { IAutoMovieFrameBody } from "../term/IAutoMovieFrameBody";

/** Some relation joins a frame, whoever it belongs to. */
export interface IAutoMovieStagingPredicateTaken {
  /** The variant. */
  readonly type: "taken";

  /** The frame of a body. */
  readonly frame: IAutoMovieFrameBody;
}
