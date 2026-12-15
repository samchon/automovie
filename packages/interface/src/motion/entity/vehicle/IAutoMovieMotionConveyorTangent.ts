import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/**
 * Links that turn with the path: `+Z` along the direction of travel, `+X`
 * along `axis`, and `+Y` their cross product, such as a chain or a track
 * shoe.
 */
export interface IAutoMovieMotionConveyorTangent {
  /** The discriminator. */
  type: "tangent";

  /**
   * The band's lateral axis in the conveyor's frame, unit, perpendicular to
   * every path segment, such as the sprocket axle.
   */
  axis: IAutoMovieVector3;
}
