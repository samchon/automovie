import type { IAutoMovieSubjectBox } from "@automovie/interface";

/*
 * The volume of one box, zero when any extent is flat.
 */
export function boxVolume(box: IAutoMovieSubjectBox): number {
  return (
    Math.max(0, box.max.x - box.min.x) *
    Math.max(0, box.max.y - box.min.y) *
    Math.max(0, box.max.z - box.min.z)
  );
}
