import type { IAutoMovieSubjectBox } from "@automovie/interface";

export function unionSubjectBoxes(
  boxes: readonly IAutoMovieSubjectBox[],
): IAutoMovieSubjectBox | null {
  if (boxes.length === 0) return null;
  const union: IAutoMovieSubjectBox = {
    min: { ...boxes[0]!.min },
    max: { ...boxes[0]!.max },
  };
  for (const box of boxes) {
    union.min.x = Math.min(union.min.x, box.min.x);
    union.min.y = Math.min(union.min.y, box.min.y);
    union.min.z = Math.min(union.min.z, box.min.z);
    union.max.x = Math.max(union.max.x, box.max.x);
    union.max.y = Math.max(union.max.y, box.max.y);
    union.max.z = Math.max(union.max.z, box.max.z);
  }
  return union;
}
