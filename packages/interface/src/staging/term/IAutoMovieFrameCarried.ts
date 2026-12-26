import type { IAutoMovieFrameReference } from "./IAutoMovieFrameReference";

/**
 * A frame carried along rigidly as a carrier moves from one frame to another.
 *
 * Its place and attitude in `to` equal those of `frame` in `from`:
 * `to * inverse(from) * frame`.
 */
export interface IAutoMovieFrameCarried {
  /** The variant. */
  readonly type: "carried";

  /** Frame that is carried along. */
  readonly frame: IAutoMovieFrameReference;

  /** Carrier frame in which `frame` is taken as fixed. */
  readonly from: IAutoMovieFrameReference;

  /** Carrier frame to which `frame` is carried. */
  readonly to: IAutoMovieFrameReference;
}
