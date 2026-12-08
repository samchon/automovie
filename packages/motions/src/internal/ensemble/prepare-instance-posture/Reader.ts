import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * Read the template's posture at a film second.
 */
export type Reader = (t: number) => IAutoMovieMotionHumanPosture;
