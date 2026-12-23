import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieHumanoidSurfaceRegionsLevel } from "./IAutoMovieHumanoidSurfaceRegionsLevel";
import type { IAutoMovieHumanoidSurfaceRegionsStation } from "./IAutoMovieHumanoidSurfaceRegionsStation";

/**
 * Where on a segment a region's ray starts: a share of the way from a bone's
 * joint toward a child joint, or the centre of the bone's collider bounds. A
 * region's station and rest-frame outward direction: the ray whose exit through
 * the segment's colliders is the region's point.
 *
 * @todo Waits for the engine to read named frames that a rig declares. Then
 *   those frames replace the fixed places of a body here.
 */
export namespace IAutoMovieHumanoidSurfaceRegions {
  /** A ray origin selected by `type`: a bone share or a stature level. */
  export type IOrigin =
    | IAutoMovieHumanoidSurfaceRegionsStation
    | IAutoMovieHumanoidSurfaceRegionsLevel;

  /**
   * A region's station and rest-frame outward direction: the ray whose exit
   * through the segment's colliders is the region's point.
   */
  export interface IDefinition {
    /** Ray origin. */
    station: IOrigin;

    /** Outward direction in the T-pose rest frame. */
    direction: IAutoMovieVector3;
  }
}
