import type {
  IAutoMoviePropBox,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Grow a box in place to hold a point. */
export function addToBox(
  box: IAutoMoviePropBox,
  point: IAutoMovieVector3,
): void {
  box.min.x = Math.min(box.min.x, point.x);
  box.min.y = Math.min(box.min.y, point.y);
  box.min.z = Math.min(box.min.z, point.z);
  box.max.x = Math.max(box.max.x, point.x);
  box.max.y = Math.max(box.max.y, point.y);
  box.max.z = Math.max(box.max.z, point.z);
}
