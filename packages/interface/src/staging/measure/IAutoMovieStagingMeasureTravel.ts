import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";

/**
 * Metres of way that the origin of a frame has covered in another one since an instant.
 *
 * It counts every part of the way, also one that leads back, so it never falls. Before the
 * instant it is 0.
 */
export interface IAutoMovieStagingMeasureTravel {
  /** The variant. */
  readonly type: "travel";

  /** The frame whose origin moves. */
  readonly frame: IAutoMovieFrameReference;

  /** The frame in which the way is seen. */
  readonly in: IAutoMovieFrameReference;

  /** The instant from which the way counts. */
  readonly since: IAutoMovieInstantReference;
}
