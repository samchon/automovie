import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The power iteration's start: a unit vector off every coordinate axis and
 * plane, so no principal direction of a foot's probes is orthogonal to it by
 * the rig's own alignment (0.6² + 0.48² + 0.64² = 1).
 */
export const WALK_LEG_CAPSULES_SEED: IAutoMovieVector3 = {
  x: 0.6,
  y: 0.48,
  z: 0.64,
};
