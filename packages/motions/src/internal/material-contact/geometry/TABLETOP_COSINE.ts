import { AutoMovieCoreFilmTolerance } from "@automovie/core";

export const TABLETOP_COSINE: number = Math.cos(
  (AutoMovieCoreFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
);
