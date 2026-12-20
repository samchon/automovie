import type { IAutoMovieVector3 } from "@automovie/interface";

/** Create a vector, each omitted component zero. */
export function create(
  x: number = 0,
  y: number = 0,
  z: number = 0,
): IAutoMovieVector3 {
  return {
    x,
    y,
    z,
  };
}
