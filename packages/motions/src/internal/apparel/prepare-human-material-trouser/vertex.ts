import type { IAutoMovieVector3 } from "@automovie/interface";

/** Read one world-space physical particle from the packed cloth sample. */
export function vertex(
  points: readonly number[],
  index: number,
): IAutoMovieVector3 {
  const position: number = index * 3;
  return {
    x: points[position]!,
    y: points[position + 1]!,
    z: points[position + 2]!,
  };
}
