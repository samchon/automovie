import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import { FILM_JUMP } from "../internal/film-tolerance/FILM_JUMP";
import { FILM_RANGE } from "../internal/film-tolerance/FILM_RANGE";

import { FILM_RIGID } from "../internal/film-tolerance/FILM_RIGID";
import { FILM_SELF } from "../internal/film-tolerance/FILM_SELF";
import { FILM_SITE } from "../internal/film-tolerance/FILM_SITE";
import { FILM_SITE_ATTITUDE } from "../internal/film-tolerance/FILM_SITE_ATTITUDE";
import { FILM_SLIP } from "../internal/film-tolerance/FILM_SLIP";

const FILM_REFINEMENT = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT;
const FILM_REFINEMENT_ANGLE = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;

/**
 * Film-scale tolerances shared by every law, planner and check.
 *
 * A frame resolves a body to about a millimetre, so a solve refines no finer
 * and a check grades what a camera shows. Read these bounds here, never from a
 * local constant. A value measured for one case keeps its own constant, and the
 * solver's joint resolution stays `AutoMovieGeometryRomTolerance`.
 */
export namespace AutoMovieCoreFilmTolerance {
  /** Position refinement resolution, in metres. */
  export const REFINEMENT: number = FILM_REFINEMENT;

  /**
   * Angle refinement resolution, in degrees.
   *
   * Half a degree moves a hand at the end of an arm about 6 mm.
   */
  export const REFINEMENT_ANGLE: number = FILM_REFINEMENT_ANGLE;

  /** Distance a contact site may lie from where it is held, in metres. */
  export const SITE: number = FILM_SITE;

  /** Angle a contact site may turn from its held attitude, in degrees. */
  export const SITE_ATTITUDE: number = FILM_SITE_ATTITUDE;

  /**
   * Depth two parts of one body may press together and still rest, in metres.
   *
   * It is the give of pressed human skin;
   * `AutoMovieCoreKinematics.HUMANOID_SKIN_GIVE` equals it.
   */
  export const SELF: number = FILM_SELF;

  /** Depth a part may press into a rigid object and still rest, in metres. */
  export const RIGID: number = FILM_RIGID;

  /** Distance a planted foot may slide while planted, in metres. */
  export const SLIP: number = FILM_SLIP;

  /**
   * Distance a joint centre may step between frames, in metres.
   *
   * The step is measured beyond the joint's own motion.
   */
  export const JUMP: number = FILM_JUMP;

  /** Degrees past a joint's range of motion still read as within it. */
  export const RANGE: number = FILM_RANGE;
}
