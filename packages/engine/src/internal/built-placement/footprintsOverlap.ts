import type { IAutoMovieSubjectBox } from "@automovie/interface";

export function footprintsOverlap(
  left: IAutoMovieSubjectBox,
  right: IAutoMovieSubjectBox,
): boolean {
  return (
    Math.max(left.min.x, right.min.x) < Math.min(left.max.x, right.max.x) &&
    Math.max(left.min.z, right.min.z) < Math.min(left.max.z, right.max.z)
  );
}
