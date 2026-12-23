import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieMotionSpatialPath } from "../../motion/command/movement/IAutoMovieMotionSpatialPath";

/**
 * A drawn rail: one section carried along the path that a motion runs on, in the
 * part's frame. It has no mass and no collider.
 *
 * Its stations are stated by distance in metres, so the place of a car on the
 * rail and the car's motion are read on one path.
 *
 * @todo Waits for the engine to run a body along the spine of a swept surface.
 *   Then one section swept along that spine replaces this type.
 */
export interface IAutoMovieModelShapeTrack {
  /** Discriminator. */
  type: "track";

  /** The path, its banking as `tilt`. */
  path: IAutoMovieMotionSpatialPath;

  /**
   * The section's outline in order round it, metres, in the path's frame: `x`
   * along its `+X` and `y` along its `+Y`, seen against the direction of travel.
   *
   * @minItems 3
   */
  section: readonly IAutoMovieVector2[];

  /**
   * Straight lengths of equal run from each point of the path to the next. Absent,
   * the fewest that keep every corner of the section within a millimetre of its
   * course and turn at most 20 degrees from one to the next.
   *
   * @type uint32
   * @minimum 1
   */
  segments?: number;
}
