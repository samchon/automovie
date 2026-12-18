/** A point on the terrain's plan. */
export interface IAutoMovieEnvironmentPathPointLocal {
  /** Discriminator. */
  type: "local";

  /** Along the terrain's `+X`, metres. */
  x: number;

  /** Along the terrain's `+Z`, metres. */
  z: number;

  /**
   * Height in the terrain's frame, metres. Absent, the path lies there on the
   * relief, or on the first pad that holds the point in its area or margin.
   */
  height?: number;
}
