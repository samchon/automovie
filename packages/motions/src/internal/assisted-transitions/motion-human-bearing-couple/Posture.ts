import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A body's posture at a second.
 */
export type Posture = (t: number) => IAutoMovieMotionHumanPosture;
