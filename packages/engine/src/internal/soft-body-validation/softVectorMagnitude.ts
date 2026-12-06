import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Euclidean length of one authored vector.
 */
export function softVectorMagnitude(vector: IAutoMovieVector3): number {
  return Math.sqrt(
    vector.x * vector.x + vector.y * vector.y + vector.z * vector.z,
  );
}
