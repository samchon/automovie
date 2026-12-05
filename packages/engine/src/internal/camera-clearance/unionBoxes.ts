import type { IAutoMovieEvaluateCameraClearanceBox } from "@automovie/interface";

/**
 * The smallest box holding both endpoint boxes of one obstacle.
 */
export function unionBoxes(
  first: IAutoMovieEvaluateCameraClearanceBox,
  second: IAutoMovieEvaluateCameraClearanceBox,
): IAutoMovieEvaluateCameraClearanceBox {
  return {
    min: {
      x: Math.min(first.min.x, second.min.x),
      y: Math.min(first.min.y, second.min.y),
      z: Math.min(first.min.z, second.min.z),
    },
    max: {
      x: Math.max(first.max.x, second.max.x),
      y: Math.max(first.max.y, second.max.y),
      z: Math.max(first.max.z, second.max.z),
    },
  };
}
