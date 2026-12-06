import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

export const TABLETOP_COSINE: number = Math.cos(
  (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
);
