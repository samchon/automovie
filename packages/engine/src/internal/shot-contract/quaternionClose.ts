import { IAutoMovieTransform } from "@automovie/interface";

import { TRANSFORM_TOLERANCE } from "./TRANSFORM_TOLERANCE";

/**
 * Whether two unit quaternions name the same rotation within the tolerance; `q`
 * and `-q` are the same rotation, so the absolute dot product is compared with
 * one.
 */
export function quaternionClose(
  left: IAutoMovieTransform["rotation"],
  right: IAutoMovieTransform["rotation"],
): boolean {
  return (
    Math.abs(
      Math.abs(
        left.x * right.x +
          left.y * right.y +
          left.z * right.z +
          left.w * right.w,
      ) - 1,
    ) <= TRANSFORM_TOLERANCE
  );
}
