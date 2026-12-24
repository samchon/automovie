import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieModelShapeTube } from "./IAutoMovieModelShapeTube";

/**
 * One convex cross-section turned about local Y: a tyre, a rim, a bevelled
 * washer. Each sector is one convex cell, in order of angle from `+X` toward
 * `+Z`.
 */
export interface IAutoMovieModelShapeRing {
  /** Discriminator. */
  type: "ring";

  /**
   * Convex cross-section, metres: `x` is the nonnegative radius and `y` the
   * height along local Y.
   *
   * @minItems 3
   */
  profile: readonly IAutoMovieVector2[];

  /**
   * Flat sectors around the axis, over `arc`. Absent, the fewest that stay within a
   * millimetre of the widest circle and turn at most 20 degrees from one to the
   * next.
   *
   * @type uint32
   * @minimum 3
   */
  segments?: number;

  /** Part of the circle the ring covers; the whole circle from `+X` when absent. */
  arc?: IAutoMovieModelShapeTube.IArc;

  /** Where the flat sectors take the stated radii, as a tube states it. */
  radii?: "vertex" | "face";
}
