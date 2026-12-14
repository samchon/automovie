import { AutoMovieCoreFilmTolerance } from "@automovie/core";

export const MINIMUM_NORMAL_COSINE: number = Math.cos(
  AutoMovieCoreFilmTolerance.SITE_ATTITUDE * Math.PI / 180,
);
