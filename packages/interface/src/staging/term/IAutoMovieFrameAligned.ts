import type { IAutoMovieFrameReference } from "./IAutoMovieFrameReference";

/**
 * A frame with the origin of one frame and the attitude of another.
 *
 * Its linear velocity is that of `place`, and its angular velocity is that of
 * `attitude`.
 */
export interface IAutoMovieFrameAligned {
  /** The variant. */
  readonly type: "aligned";

  /** Frame that gives the origin. */
  readonly place: IAutoMovieFrameReference;

  /** Frame that gives the attitude. */
  readonly attitude: IAutoMovieFrameReference;
}
