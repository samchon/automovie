import type { IAutoMovieEvaluateCameraClearanceBox } from "@automovie/interface";

/**
 * Grow a box by a radius on every side, the box a sphere centre must enter to
 * touch it; this over-covers the rounded corners, which keeps it conservative.
 */
export function inflateBox(
  box: IAutoMovieEvaluateCameraClearanceBox,
  radius: number,
): IAutoMovieEvaluateCameraClearanceBox {
  return {
    min: {
      x: box.min.x - radius,
      y: box.min.y - radius,
      z: box.min.z - radius,
    },
    max: {
      x: box.max.x + radius,
      y: box.max.y + radius,
      z: box.max.z + radius,
    },
  };
}
