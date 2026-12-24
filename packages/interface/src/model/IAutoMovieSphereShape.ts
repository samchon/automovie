/** Sphere centred at the model part's local origin. */
export interface IAutoMovieSphereShape {
  /** Discriminator. */
  type: "sphere";

  /**
   * Finite positive radius, metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;

  /**
   * Farthest a facet may lie inside the sphere when the shape is meshed, metres.
   * Omitted, it is a millimetre, and no facet turns more than 20 degrees from the
   * next.
   *
   * @exclusiveMinimum 0
   */
  deviation?: number;
}
