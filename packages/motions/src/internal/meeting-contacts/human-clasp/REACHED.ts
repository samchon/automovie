import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

/**
 * The largest miss of a fit that still counts as reaching the clasp and the
 * pump's top and bottom, millimetres of the hand (the position's miss plus
 * the rotation's arc over the hand's length, `HumanGraspSearch`): how far a
 * held contact site may lie from where it is held on film
 * (`AutoMovieEngineFilmTolerance.SITE`, 5 mm), below which the camera does
 * not read a clasped hand as off the other. A turn past it leaves the wrist
 * short at one end of the pump (the wrist's ulnar deviation ends at 30
 * degrees and the pump takes about 5.5 more).
 */
export const REACHED: number = 1000 * AutoMovieEngineFilmTolerance.SITE;
