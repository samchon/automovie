import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * The posture without its arms at a second.
 * Parameter t: Seconds.
 * Returns: The posture.
 */
export type BodyAt = (t: number) => IAutoMovieMotionHumanPosture;
