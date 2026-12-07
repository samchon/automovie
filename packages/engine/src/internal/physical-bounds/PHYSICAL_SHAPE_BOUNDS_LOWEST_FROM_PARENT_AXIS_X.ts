import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Fixed unit directions are read without mutation by quaternion rotation.
 */
export const PHYSICAL_SHAPE_BOUNDS_LOWEST_FROM_PARENT_AXIS_X: Readonly<IAutoMovieVector3> = {
  x: 1,
  y: 0,
  z: 0,
};
