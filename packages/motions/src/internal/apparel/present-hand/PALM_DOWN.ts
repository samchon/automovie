import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * The presented palm's turn in the performer's floor frame: half a turn about
 * the forward axis, so the palm's outward normal points down and its fingers
 * stay forward.
 */
export const PALM_DOWN: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: 1,
  w: 0,
};
