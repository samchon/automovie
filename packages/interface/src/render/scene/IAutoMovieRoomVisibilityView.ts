import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";

/**
 * Where a camera looks and how much its picture shows, as a pinhole.
 *
 * A lens with an open aperture sees a little past the border and past each
 * opening. A caller who needs that states a wider field.
 */
export interface IAutoMovieRoomVisibilityView {
  /** World rotation of the camera, which looks down its local `-Z`. */
  rotation: IAutoMovieQuaternion;

  /**
   * Vertical field of view in degrees.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 180
   */
  fovY: number;

  /**
   * Width of the picture over its height.
   *
   * @exclusiveMinimum 0
   */
  aspect: number;
}
