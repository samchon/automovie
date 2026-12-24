import { FILM_BEARING as internalFILM_BEARING } from "../internal/film-tolerance/FILM_BEARING";
import { FILM_JUMP as internalFILM_JUMP } from "../internal/film-tolerance/FILM_JUMP";
import { FILM_RANGE as internalFILM_RANGE } from "../internal/film-tolerance/FILM_RANGE";
import { FILM_REFINEMENT as internalFILM_REFINEMENT } from "../internal/film-tolerance/FILM_REFINEMENT";
import { FILM_REFINEMENT_ANGLE as internalFILM_REFINEMENT_ANGLE } from "../internal/film-tolerance/FILM_REFINEMENT_ANGLE";
import { FILM_RIGID as internalFILM_RIGID } from "../internal/film-tolerance/FILM_RIGID";
import { FILM_SELF as internalFILM_SELF } from "../internal/film-tolerance/FILM_SELF";
import { FILM_SITE as internalFILM_SITE } from "../internal/film-tolerance/FILM_SITE";
import { FILM_SITE_ATTITUDE as internalFILM_SITE_ATTITUDE } from "../internal/film-tolerance/FILM_SITE_ATTITUDE";
import { FILM_SLIP as internalFILM_SLIP } from "../internal/film-tolerance/FILM_SLIP";

/** Shared film tolerance operations. */
export namespace AutoMovieGeometryFilmToleranceOperations {
  export const FILM_REFINEMENT = internalFILM_REFINEMENT;
  export const FILM_REFINEMENT_ANGLE = internalFILM_REFINEMENT_ANGLE;
  /** Gap in metres within which a sole still bears on the ground. */
  export const FILM_BEARING: number = internalFILM_BEARING;
  export const FILM_JUMP: number = internalFILM_JUMP;
  export const FILM_RANGE: number = internalFILM_RANGE;
  export const FILM_RIGID: number = internalFILM_RIGID;
  export const FILM_SELF: number = internalFILM_SELF;
  export const FILM_SITE: number = internalFILM_SITE;
  export const FILM_SITE_ATTITUDE: number = internalFILM_SITE_ATTITUDE;
  export const FILM_SLIP: number = internalFILM_SLIP;
}
