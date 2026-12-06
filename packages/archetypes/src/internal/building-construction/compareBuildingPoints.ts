import type { IAutoMovieProfilePoint } from "@automovie/interface";

/**
 * Order a straight segment by X then Z, preserving exact authored point
 * identities.
 */
export function compareBuildingPoints(
  a: IAutoMovieProfilePoint,
  b: IAutoMovieProfilePoint,
): number {
  return a.x - b.x || a.y - b.y;
}
