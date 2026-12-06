import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

/** The least cosine between a digit's normal and its opposed contact normal. */
export const MIN_FACING: number = Math.cos(
  (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
);
