import type { IAutoMovieModelProducts } from "@automovie/interface";

/**
 * What decides which polygon parts can collide, as the `humanSegments` product
 * carries it.
 */
export type IHumanPolygonContactProfile = Pick<
  IAutoMovieModelProducts.IHumanSegments,
  "segments" | "collisionExclusions" | "joints"
>;
