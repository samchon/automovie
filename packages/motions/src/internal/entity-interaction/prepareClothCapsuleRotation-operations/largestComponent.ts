import type { IAutoMovieVector3 } from "@automovie/interface";

/** Measure the largest component without overflowing a vector norm. */
export function largestComponent(vector: IAutoMovieVector3): number {
  return Math.max(Math.abs(vector.x), Math.abs(vector.y), Math.abs(vector.z));
}
