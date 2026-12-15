import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePerspectiveFrustumLens } from "./IAutoMoviePerspectiveFrustumLens";
import type { IAutoMovieResolvedCamera } from "./IAutoMovieResolvedCamera";

/**
 * Inputs of the test whether a world-space segment meets a camera frustum. The
 * test reads its inputs without retaining or changing them.
 */
export namespace IAutoMovieIntersectsPerspectiveFrustumSegment {
  /**
   * A lens, a camera and a world segment, tested for inclusive intersection
   * with the camera's view frustum.
   *
   * Use it for a subject whose height matters, such as a standing figure. A
   * close shot can frame a figure's middle while both ends are off screen, so
   * testing chosen points reports it absent. Touching a face counts as meeting.
   * A malformed delivery crop throws a `RangeError`.
   *
   * The segment is clipped against the frustum's six half-spaces in its own
   * parameter, which gives exact crossings rather than samples.
   */
  export interface IProps extends IAutoMoviePerspectiveFrustumLens {
    /**
     * World placement in metres with a nearly unit rotation. The camera looks
     * along local -Z.
     */
    camera: IAutoMovieResolvedCamera;

    /** Finite first endpoint in world metres; equal to `to` for a point test. */
    from: IAutoMovieVector3;

    /** Finite second endpoint in world metres; endpoint order is irrelevant. */
    to: IAutoMovieVector3;
  }
}
