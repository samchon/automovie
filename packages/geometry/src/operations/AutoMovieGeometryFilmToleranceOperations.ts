import { FILM_REFINEMENT as internalFILM_REFINEMENT } from "../internal/film-tolerance/FILM_REFINEMENT";
import { FILM_REFINEMENT_ANGLE as internalFILM_REFINEMENT_ANGLE } from "../internal/film-tolerance/FILM_REFINEMENT_ANGLE";
import { FILM_SELF as internalFILM_SELF } from "../internal/film-tolerance/FILM_SELF";
import { FILM_SITE as internalFILM_SITE } from "../internal/film-tolerance/FILM_SITE";

/** Shared film tolerance operations. */
export namespace AutoMovieGeometryFilmToleranceOperations {
  export const FILM_REFINEMENT = internalFILM_REFINEMENT;
  export const FILM_REFINEMENT_ANGLE = internalFILM_REFINEMENT_ANGLE;
  export const FILM_SELF: number = internalFILM_SELF;
  export const FILM_SITE: number = internalFILM_SITE;
}
