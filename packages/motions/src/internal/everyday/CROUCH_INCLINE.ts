import type { IAutoMovieMotionHumanCrouch } from "@automovie/interface";

/**
 * A crouch's forward inclination at the lowest pose, degrees: the measured
 * 34.7 degree mean at 107.2 degrees of knee flexion (Kasahara et al. 2024) and
 * the mean of the 33.2 and 32.6 degree C7-L5 means of the deep squat (Endo,
 * Miura and Sakamoto 2020, Table 1).
 */
export const CROUCH_INCLINE: Readonly<
  Record<IAutoMovieMotionHumanCrouch.Depth, number>
> = { partial: 34.7, full: 32.9 };
