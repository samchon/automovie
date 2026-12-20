import type { IAutoMovieVector3 } from "@automovie/interface";

/** Scale a direction without forming a potentially overflowing reciprocal. */
export function divideVector(
  vector: IAutoMovieVector3,
  scale: number,
): IAutoMovieVector3 {
  return {
    x: vector.x / scale,
    y: vector.y / scale,
    z: vector.z / scale,
  };
}
