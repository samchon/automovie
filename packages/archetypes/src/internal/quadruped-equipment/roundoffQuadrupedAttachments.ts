import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Fixed-size rigid geometry arithmetic budget, never an authored gap or
 * contact tolerance.
 */
export function roundoffQuadrupedAttachments(
  left: IAutoMovieVector3,
  right: IAutoMovieVector3,
  length: number,
): number {
  return (
    64 *
    Number.EPSILON *
    Math.max(
      1,
      Math.abs(length),
      Math.abs(left.x),
      Math.abs(left.y),
      Math.abs(left.z),
      Math.abs(right.x),
      Math.abs(right.y),
      Math.abs(right.z),
    )
  );
}
