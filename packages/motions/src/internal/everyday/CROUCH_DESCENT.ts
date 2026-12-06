import type { IAutoMovieMotionHumanCrouch } from "@automovie/interface";

/**
 * A crouch's descent seconds by depth at the reference hip height: half of a
 * self-paced squat's 1.92 s repetition (Hannan and King 2022), and that times
 * the square root of 150 / 100 for the full squat's greater knee travel.
 */
export const CROUCH_DESCENT: Readonly<
  Record<IAutoMovieMotionHumanCrouch.Depth, number>
> = { partial: 1.0, full: 1.2247 };
