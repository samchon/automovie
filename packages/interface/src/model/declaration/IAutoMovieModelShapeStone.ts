/**
 * An irregular stone as one convex cell: a cobble, a boulder.
 *
 * It lies on a flat base at local `y = 0`, with its greatest level extent along
 * X and the middle of its plan on the origin. Equal seeds give one outline at
 * every diameter.
 */
export interface IAutoMovieModelShapeStone {
  /** Discriminator. */
  type: "stone";

  /**
   * Its greatest level extent, metres.
   *
   * @exclusiveMinimum 0
   */
  diameter: number;

  /**
   * Seed for the outline, in sixteen hexadecimal digits.
   *
   * @pattern ^[0-9A-Fa-f]{16}$
   */
  seed: string;
}
