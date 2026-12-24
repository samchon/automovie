/**
 * An irregular stone as one convex cell: a cobble, a slab, a boulder.
 *
 * It lies on a flat base at local `y = 0`, with the middle of its plan on the
 * origin. Its corners are drawn evenly over an ellipsoid, each shifted by the
 * seed by at most a quarter of their mean distance, and the lowest part is cut
 * off for the base. Equal seeds give one outline at every size.
 */
export interface IAutoMovieModelShapeStone {
  /** Discriminator. */
  type: "stone";

  /**
   * Its extent along X, metres. Without `breadth` it is its greatest level extent.
   *
   * @exclusiveMinimum 0
   */
  diameter: number;

  /**
   * Its extent along Y, from the base to the top, metres. Absent, it follows from
   * the drawn corners.
   *
   * @exclusiveMinimum 0
   */
  height?: number;

  /**
   * Its extent along Z, metres. Absent, it follows from the drawn corners.
   *
   * @exclusiveMinimum 0
   */
  breadth?: number;

  /**
   * How many corners are drawn before the base is cut: few make a splinter, many a
   * worn pebble. Absent, it has eleven, one at the top and two rings of five, of
   * which the lower one bounds the base.
   *
   * @type uint32
   * @minimum 4
   */
  corners?: number;

  /**
   * Seed for the outline, in sixteen hexadecimal digits.
   *
   * @pattern ^[0-9A-Fa-f]{16}$
   */
  seed: string;
}
