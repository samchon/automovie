import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

/** The farthest reach of a box's bounds from the guide's axis. */
export function radialBound(
  { min, max }: IAutoMoviePhysicalShapeBounds.IResult,
): number {
  return Math.hypot(
    Math.max(Math.abs(min.x), Math.abs(max.x)),
    Math.max(Math.abs(min.z), Math.abs(max.z)),
  );
}
