import { AutoMovieGeometryFilmToleranceOperations as Film } from "@automovie/geometry";

/**
 * Degrees that a solved joint stays inside its range, so that the curve between
 * two solved instants also stays within it. No picture shows that much.
 */
export const RANGE_INSET: number = Film.FILM_REFINEMENT_ANGLE;
