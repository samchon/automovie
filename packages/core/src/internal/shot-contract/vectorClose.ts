import { IAutoMovieVector3 } from "@automovie/interface";

import { TRANSFORM_TOLERANCE } from "./TRANSFORM_TOLERANCE";

/**
 * Whether two vectors agree on every component within the tolerance.
 */
export function vectorClose(
  left: IAutoMovieVector3,
  right: IAutoMovieVector3,
): boolean {
  return (
    Math.abs(left.x - right.x) <= TRANSFORM_TOLERANCE &&
    Math.abs(left.y - right.y) <= TRANSFORM_TOLERANCE &&
    Math.abs(left.z - right.z) <= TRANSFORM_TOLERANCE
  );
}
