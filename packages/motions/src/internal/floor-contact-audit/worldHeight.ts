import type { IAutoMovieVector3 } from "@automovie/interface";

/** Use the world plane when no support frame is given. */
export function worldHeight(point: IAutoMovieVector3): number {
  return point.y;
}
