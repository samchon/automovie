import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Whether each principal moment is positive.
 */
export function positiveMoments(value: IAutoMovieVector3): boolean {
  return value.x > 0 && value.y > 0 && value.z > 0;
}
