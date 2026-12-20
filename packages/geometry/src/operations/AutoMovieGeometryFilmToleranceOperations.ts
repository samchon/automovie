import { FILM_REFINEMENT as internalFILM_REFINEMENT } from "../internal/film-tolerance/FILM_REFINEMENT";
import { FILM_REFINEMENT_ANGLE as internalFILM_REFINEMENT_ANGLE } from "../internal/film-tolerance/FILM_REFINEMENT_ANGLE";

/** Shared film tolerance operations. */
export namespace AutoMovieGeometryFilmToleranceOperations {
  export const FILM_REFINEMENT = internalFILM_REFINEMENT;
  export const FILM_REFINEMENT_ANGLE = internalFILM_REFINEMENT_ANGLE;
}
