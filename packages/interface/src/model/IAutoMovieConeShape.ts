/** Cone aligned to local Y: base at `+height / 2`, apex at `-height / 2`. */
export interface IAutoMovieConeShape {
  /** Discriminator. */
  type: "cone";

  /**
   * Finite positive base radius, metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;

  /**
   * Finite positive full height along local Y, metres.
   *
   * @exclusiveMinimum 0
   */
  height: number;

  /**
   * Farthest a facet may lie inside the cone when the shape is meshed, metres.
   * Omitted, a circle has 16 sides and a sphere 12 bands at any size.
   *
   * @exclusiveMinimum 0
   */
  deviation?: number;
}
