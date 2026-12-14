import { IAutoMovieTransform } from "@automovie/interface";

/**
 * Rotation of a placement whose orientation is never read.
 */
export const IDENTITY_ROTATION: IAutoMovieTransform["rotation"] = {
  x: 0,
  y: 0,
  z: 0,
  w: 1,
};
