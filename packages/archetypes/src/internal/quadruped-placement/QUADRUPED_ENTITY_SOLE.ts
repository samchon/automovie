import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * A sole's attitude at rest in the model's frame: a half turn about the
 * forward axis, so its +Y points down out of the sole and its +Z stays forward.
 */
export const QUADRUPED_ENTITY_SOLE: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: 1,
  w: 0,
};
