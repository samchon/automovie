import type { IAutoMovieRegionTriangulation } from "@automovie/interface";

/**
 * An admitted area of a plan: its outer ring counterclockwise and its holes
 * clockwise, as planar points whose `y` is the plan's `Z`, so the area lies to
 * the left of every edge.
 */
export interface IEnvironmentOutline {
  /** The rings and their triangles. */
  readonly region: IAutoMovieRegionTriangulation;

  /**
   * The name of the edge that starts at each point of the region. An edge of a
   * hole is named `holes.<hole>.<edge>`.
   */
  readonly edges: readonly string[];
}
