import type { IAutoMovieModelProducts } from "@automovie/interface";

/**
 * What decides which polygon parts can collide. A complete physical profile
 * and the neutral `humanSegments` product both carry it.
 */
export type IHumanPolygonContactProfile = Pick<
  IAutoMovieModelProducts.IHumanSegments,
  "segments" | "collisionExclusions" | "joints"
>;
