import type { IAutoMovieVector3 } from "@automovie/interface";

export function magnitude(point: IAutoMovieVector3): number {
  return Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z));
}
