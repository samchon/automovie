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
   * Omitted, a circle has 16 sides and a sphere 12 bands at any size.
   *
   * @exclusiveMinimum 0
   */
  deviation?: number;
}
