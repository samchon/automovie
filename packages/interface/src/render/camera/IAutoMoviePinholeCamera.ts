import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * A camera in the OpenCV and COLMAP convention: its axes point right (+X),
 * down (+Y) and into the picture (+Z).
 *
 * A world point `p` in metres is `q = rotation * p + translation` in the
 * camera, its viewing depth is `q.z`, and it falls on the pixel position
 * `(fx * q.x / q.z + cx, fy * q.y / q.z + cy)`. Pixel positions count from the
 * picture's top left corner, so the first pixel's centre is `(0.5, 0.5)`. The
 * four intrinsics are COLMAP's `PINHOLE` parameters. The camera stands at
 * `-inverse(rotation) * translation`.
 */
export interface IAutoMoviePinholeCamera {
  /** Horizontal focal length in pixels. */
  fx: number;

  /** Vertical focal length in pixels. */
  fy: number;

  /** Principal point from the left edge, in pixels. */
  cx: number;

  /** Principal point from the top edge, in pixels. */
  cy: number;

  /** Unit rotation from world axes to camera axes. */
  rotation: IAutoMovieQuaternion;

  /** The world origin in the camera, in metres. */
  translation: IAutoMovieVector3;
}
