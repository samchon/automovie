import type { IAutoMovieBodySet } from "../term/IAutoMovieBodySet";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";

/**
 * Cubic metres of a solid that lie below a plane, such as what a tilted hollow
 * still holds.
 */
export interface IAutoMovieStagingMeasureVolume {
  /** The variant. */
  readonly type: "volume";

  /** The solid that bounds the volume. */
  readonly of: IAutoMovieBodySet.IPart;

  /**
   * The plane: the XZ plane of this frame, with below on the side of its
   * negative `+Y`.
   */
  readonly plane: IAutoMovieFrameReference;
}
