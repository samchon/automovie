import type { IAutoMovieSubjectBox } from "@automovie/interface";

/*
 * The volume two boxes share, zero when they only touch or miss.
 */
export function sharedVolume(
  left: IAutoMovieSubjectBox,
  right: IAutoMovieSubjectBox,
): number {
  return (
    Math.max(
      0,
      Math.min(left.max.x, right.max.x) - Math.max(left.min.x, right.min.x),
    ) *
    Math.max(
      0,
      Math.min(left.max.y, right.max.y) - Math.max(left.min.y, right.min.y),
    ) *
    Math.max(
      0,
      Math.min(left.max.z, right.max.z) - Math.max(left.min.z, right.min.z),
    )
  );
}
