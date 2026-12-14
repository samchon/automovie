import type { IAutoMovieModel } from "@automovie/interface";

/**
 * Model fields that resolve a placed graphic to a surface.
 */
export type SurfaceGraphicModel = Pick<IAutoMovieModel, "id" | "affordances"> &
  Partial<Pick<IAutoMovieModel, "parts">>;
