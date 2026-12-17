import type { AutoMovieArchetypeQuadrupedLameness } from "../../animals/domestic/AutoMovieArchetypeQuadrupedLameness";

/**
   * The grade's multiple of the detection threshold: 1, 2 and 4, authored and
   * provisional above the subtle grade.
   */
export function multipleQuadrupedLameness(
  grade: AutoMovieArchetypeQuadrupedLameness.Grade,
): number {
  switch (grade) {
    case "subtle":
      return 1;
    case "mild":
      return 2;
    case "moderate":
      return 4;
  }
}
