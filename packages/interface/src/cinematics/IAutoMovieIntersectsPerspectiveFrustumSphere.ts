import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePerspectiveFrustumLens } from "./IAutoMoviePerspectiveFrustumLens";
import type { IAutoMovieResolvedCamera } from "./IAutoMovieResolvedCamera";

/**
 * Inputs of the conservative test whether a world-space sphere may meet a
 * camera frustum. The test reads its inputs without retaining or changing them.
 */
export namespace IAutoMovieIntersectsPerspectiveFrustumSphere {
  /**
   * A lens, a camera and a world sphere, tested for possible intersection with
   * the camera's view frustum.
   *
   * Use it for culling, where a false positive only costs a draw. The centre's
   * signed distance to each of the six frustum planes is compared with the
   * radius. A sphere just outside a frustum corner can answer true. Never pad
   * projected NDC coordinates in place of the radius.
   *
   * A non-finite or negative radius answers false. A malformed delivery crop
   * throws a `RangeError` only when the side planes are reached. Rounding at
   * the boundary is not certified.
   */
  export interface IProps extends IAutoMoviePerspectiveFrustumLens {
    /**
     * World placement in metres with a nearly unit rotation. The camera looks
     * along local -Z.
     */
    camera: IAutoMovieResolvedCamera;

    /** Finite sphere centre in world metres. */
    center: IAutoMovieVector3;

    /** Radius in metres; zero tests a point. */
    radius: number;
  }
}
