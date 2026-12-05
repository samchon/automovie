import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

/**
 * How far a contact may miss its target, millimetres: the give of a pressed
 * skin the audits read a contact with
 * (`AutoMovieEngineFilmTolerance.SELF`).
 */
export const SUPPORT_MISS: number = AutoMovieEngineFilmTolerance.SELF * 1000;
