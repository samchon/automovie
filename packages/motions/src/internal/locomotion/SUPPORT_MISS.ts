import { AutoMovieCoreFilmTolerance } from "@automovie/core";

/**
 * How far a contact may miss its target, millimetres: the give of a pressed
 * skin the audits read a contact with
 * (`AutoMovieCoreFilmTolerance.SELF`).
 */
export const SUPPORT_MISS: number = AutoMovieCoreFilmTolerance.SELF * 1000;
