import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * A point where a ray leaves a segment's colliders, with their outward normal
 * there.
 *
 * @todo Waits for the engine to read named frames that a rig declares. Then
 *   those frames replace the fixed places of a body here.
 */
export namespace IAutoMovieHumanoidSurfaceRays {
  /**
   * A point where a ray leaves a segment's colliders, with their outward normal
   * there.
   */
  export interface ISurfacePoint {
    /** The point, world metres in the rest pose. */
    point: IAutoMovieVector3;

    /** The outward unit normal there. */
    normal: IAutoMovieVector3;
  }
}
