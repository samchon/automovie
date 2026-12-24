import { FILM_BEARING as internalFILM_BEARING } from "../internal/film-tolerance/FILM_BEARING";
import { FILM_RANGE as internalFILM_RANGE } from "../internal/film-tolerance/FILM_RANGE";
import { FILM_REFINEMENT as internalFILM_REFINEMENT } from "../internal/film-tolerance/FILM_REFINEMENT";
import { FILM_REFINEMENT_ANGLE as internalFILM_REFINEMENT_ANGLE } from "../internal/film-tolerance/FILM_REFINEMENT_ANGLE";
import { FILM_SELF as internalFILM_SELF } from "../internal/film-tolerance/FILM_SELF";
import { FILM_SITE as internalFILM_SITE } from "../internal/film-tolerance/FILM_SITE";

/** Shared film tolerance operations. */
export namespace AutoMovieGeometryFilmToleranceOperations {
  export const FILM_REFINEMENT = internalFILM_REFINEMENT;
  export const FILM_REFINEMENT_ANGLE = internalFILM_REFINEMENT_ANGLE;
  /** Gap in metres within which a sole still bears on the ground. */
  export const FILM_BEARING: number = internalFILM_BEARING;
  export const FILM_RANGE: number = internalFILM_RANGE;
  export const FILM_SELF: number = internalFILM_SELF;
  export const FILM_SITE: number = internalFILM_SITE;
}
