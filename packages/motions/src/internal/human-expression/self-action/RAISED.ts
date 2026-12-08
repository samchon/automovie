import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * A raised right hand's turn in its shoulder's frame: the fingers' +Z up and
 * the palm's +Y toward the midline (+X), the turn an arm flexed overhead from
 * its hanging rest keeps, with no turn of the upper arm. The left hand takes
 * its mirror across the midline.
 */
export const RAISED: IAutoMovieQuaternion = {
  x: -0.5,
  y: -0.5,
  z: -0.5,
  w: 0.5,
};
