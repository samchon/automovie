import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A tuple as a vector.
 */
export function humanCanonicalBodyVector(
  p: readonly number[],
): IAutoMovieVector3 {
  return { x: p[0]!, y: p[1]!, z: p[2]! };
}
