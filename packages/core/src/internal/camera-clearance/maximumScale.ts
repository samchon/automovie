import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Largest absolute component of a scale, the factor a sphere grows by.
 */
export function maximumScale(scale: IAutoMovieVector3): number {
  return Math.max(Math.abs(scale.x), Math.abs(scale.y), Math.abs(scale.z));
}
