import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Scale one model-local point per axis.
 */
export function scaled(
  point: IAutoMovieVector3,
  scale: IAutoMovieVector3,
): IAutoMovieVector3 {
  return {
    x: point.x * scale.x,
    y: point.y * scale.y,
    z: point.z * scale.z,
  };
}
