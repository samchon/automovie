import type { IAutoMovieSubjectBox } from "@automovie/interface";

/* Inclusive faces keep touching boxes in the collision candidate set. */
export function subjectBoxesOverlap(
  a: IAutoMovieSubjectBox,
  b: IAutoMovieSubjectBox,
): boolean {
  return (
    a.min.x <= b.max.x &&
    b.min.x <= a.max.x &&
    a.min.y <= b.max.y &&
    b.min.y <= a.max.y &&
    a.min.z <= b.max.z &&
    b.min.z <= a.max.z
  );
}
