import { AutoMovieCoreFilmTolerance } from "@automovie/core";

/** The least cosine between a digit's normal and its opposed contact normal. */
export const MIN_FACING: number = Math.cos(
  (AutoMovieCoreFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
);
