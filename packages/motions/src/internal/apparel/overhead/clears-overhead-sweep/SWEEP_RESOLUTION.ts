import { AutoMovieCoreFilmTolerance } from "@automovie/core";

/**
 * Refuse an unresolved sweep within one hundredth of the skin distance.
 */
export const SWEEP_RESOLUTION: number = AutoMovieCoreFilmTolerance.SELF / 100;
