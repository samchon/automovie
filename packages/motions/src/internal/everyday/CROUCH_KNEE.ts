import type { IAutoMovieMotionHumanCrouch } from "@automovie/interface";

/**
 * A crouch's knee flexion at the lowest pose by depth, degrees (Escamilla
 * 2001; the range table's end for `full`).
 */
export const CROUCH_KNEE: Readonly<Record<IAutoMovieMotionHumanCrouch.Depth, number>> =
  { partial: 100, full: 150 };
