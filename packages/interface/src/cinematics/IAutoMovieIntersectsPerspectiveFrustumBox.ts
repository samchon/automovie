import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePerspectiveFrustumLens } from "./IAutoMoviePerspectiveFrustumLens";
import type { IAutoMovieResolvedCamera } from "./IAutoMovieResolvedCamera";

/**
 * Inputs of the test whether a world-space box meets a camera frustum. The test
 * reads its inputs without retaining or changing them.
 */
export namespace IAutoMovieIntersectsPerspectiveFrustumBox {
  /**
   * A lens, a camera and an axis-aligned world box, tested for inclusive
   * intersection with the camera's view frustum.
   *
   * Use it to judge whether a subject with real extent, such as a crowd, is in
   * frame. A single point cannot answer for a mass. Touching counts as meeting.
   * A malformed delivery crop throws a `RangeError`.
   *
   * Two convex polyhedra meet exactly when an edge of one meets the other. The
   * test clips the twelve box edges against the frustum's six half-spaces, and
   * the twelve frustum edges against the box's three slabs.
   */
  export interface IProps extends IAutoMoviePerspectiveFrustumLens {
    /**
     * World placement in metres with a nearly unit rotation. The camera looks
     * along local -Z.
     */
    camera: IAutoMovieResolvedCamera;

    /** Finite lower world corner in metres, no greater than `max` on any axis. */
    min: IAutoMovieVector3;

    /** Finite upper world corner in metres; zero-width axes are allowed. */
    max: IAutoMovieVector3;
  }
}
