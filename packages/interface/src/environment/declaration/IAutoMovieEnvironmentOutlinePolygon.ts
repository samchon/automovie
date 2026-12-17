import type { IAutoMovieEnvironmentPlanPoint } from "./IAutoMovieEnvironmentPlanPoint";

/**
 * A simple polygon, concave or not, in either direction round. Its edges are
 * named `0`, `1` and so on, each from the vertex of that index to the next.
 */
export interface IAutoMovieEnvironmentOutlinePolygon {
  /** Discriminator. */
  type: "polygon";

  /**
   * Corners in order, the first not repeated at the end.
   *
   * @minItems 3
   */
  vertices: readonly IAutoMovieEnvironmentPlanPoint[];

  /** Rings cut out of it, strictly inside and apart from each other. */
  holes?: readonly (readonly IAutoMovieEnvironmentPlanPoint[])[];
}
