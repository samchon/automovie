import { AutoMovieCoreFilmTolerance } from "@automovie/core";

/** The least up component of a level bearing foot. */
export const ONE_FOOT_UP_LIMIT: number = Math.cos(
  AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180,
);
