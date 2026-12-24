import type { IAutoMovieVector3 } from "../primitive/IAutoMovieVector3";
import type { IAutoMovieSurfaceFrame } from "./IAutoMovieSurfaceFrame";

/**
 * Centroid-based source frame and read-only local offsets for one rigid set of
 * points.
 *
 * Preparation accepts three or more finite metre points that spread over one
 * plane. The first edge supplies heading, the plane that fits the points best
 * supplies the normal, and their winding or an optional reference chooses its
 * sign. Treat the returned offsets as read-only
 * and use them as a unit.
 */
export interface IAutoMoviePreparedSurfaceFrame {
  /**
   * Owned source centroid and unit heading and normal. The source basis
   * supports a rigid round trip in the same metre frame.
   */
  readonly frame: IAutoMovieSurfaceFrame;

  /**
   * Owned centroid-relative offsets in original point order, in metres
   * along forward, normal cross forward and normal.
   *
   * Supply the prepared finite offsets to the placement operation. A
   * destination basis reconstructs coordinates without resizing the source
   * sample.
   */
  readonly offsets: readonly Readonly<IAutoMovieVector3>[];
}
