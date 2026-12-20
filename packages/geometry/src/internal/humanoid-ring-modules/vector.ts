import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A position tuple as a vector.
 */
export function vector(
  tuple: readonly [number, number, number],
): IAutoMovieVector3 {
  return { x: tuple[0], y: tuple[1], z: tuple[2] };
}
