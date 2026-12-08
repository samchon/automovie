import type { IAutoMovieQuaternion } from "@automovie/interface";

/** A half turn about the Y–Z bisector maps palm +Y forward and finger +Z up. */
export const CONTEST_PALM: IAutoMovieQuaternion = {
  x: 0,
  y: Math.SQRT1_2,
  z: Math.SQRT1_2,
  w: 0,
};
