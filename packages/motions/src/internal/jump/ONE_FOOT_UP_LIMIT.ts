import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

/** The least up component of a level bearing foot. */
export const ONE_FOOT_UP_LIMIT: number = Math.cos(
  AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180,
);
