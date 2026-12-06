import type { IAutoMovieProfilePoint } from "@automovie/interface";

/**
 * Make the normalized key; JSON numeric spellings collapse negative zero.
 */
export function buildingPointKey(point: IAutoMovieProfilePoint): string {
  return `${point.x},${point.y}`;
}
