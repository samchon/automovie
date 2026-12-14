import { AutoMovieCorePlanarHull } from "@automovie/core";

/**
 * The corners of floor points' hull.
 */
export const vertices: ReturnType<
  typeof AutoMovieCorePlanarHull.prepareVertices<"x", "z">
> = AutoMovieCorePlanarHull.prepareVertices("x", "z");
