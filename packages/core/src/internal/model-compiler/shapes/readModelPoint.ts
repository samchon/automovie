import type {
  IAutoMovieModelPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A point in the part's frame, once its anchor is placed.
 *
 * @throws {Error} If it is still an anchor.
 */
export function readModelPoint(point: IAutoMovieModelPoint): IAutoMovieVector3 {
  if ("part" in point)
    throw new Error("its points hold an anchor that is not placed");
  return point;
}
