import { AutoMovieEnginePlanarHull } from "@automovie/engine";

/**
 * The corners of floor points' hull.
 */
export const vertices: ReturnType<
  typeof AutoMovieEnginePlanarHull.prepareVertices<"x", "z">
> = AutoMovieEnginePlanarHull.prepareVertices("x", "z");
