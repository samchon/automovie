import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

export const MINIMUM_NORMAL_COSINE: number = Math.cos(
  AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI / 180,
);
