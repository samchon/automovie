import type {
  IAutoMovieProfilePoint,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A point of a section's plane, in the plane's frame. */
export function liftModelSectionPoint({
  x,
  y,
}: IAutoMovieProfilePoint): IAutoMovieVector3 {
  return { x: y, y: 0, z: x };
}
