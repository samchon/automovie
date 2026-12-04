import type { IAutoMovieHumanBodyBox } from "@automovie/interface";

export function range(
  breadth: number,
  depth: number,
): IAutoMovieHumanBodyBox.RangeResult {
  return [2 * Math.hypot(breadth, depth), 2 * (breadth + depth)];
}
