import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * A right hand's turn in its shoulder's frame on an arm swung up level ahead:
 * the fingers' +Z forward and the palm's +Y toward the midline (+X), the turn
 * an arm flexed from its hanging rest keeps, with no turn of the upper arm.
 * The left hand takes its mirror across the midline.
 */
export const SWEPT: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: -Math.SQRT1_2,
  w: Math.SQRT1_2,
};
