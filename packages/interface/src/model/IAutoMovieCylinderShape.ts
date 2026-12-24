/** Closed cylinder along local Y, with its midpoint at the local origin. */
export interface IAutoMovieCylinderShape {
  /** Discriminator. */
  type: "cylinder";

  /**
   * Finite positive radius of both ends, metres.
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
   * Farthest a facet may lie inside the cylinder when the shape is meshed, metres.
   * Omitted, it is a millimetre, and no facet turns more than 20 degrees from the
   * next.
   *
   * @exclusiveMinimum 0
   */
  deviation?: number;
}
