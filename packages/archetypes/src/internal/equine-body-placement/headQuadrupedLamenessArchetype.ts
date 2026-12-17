import type { AutoMovieArchetypeQuadrupedLameness } from "../../animals/domestic/AutoMovieArchetypeQuadrupedLameness";
import { multipleQuadrupedLameness } from "./multipleQuadrupedLameness";

/** The head's vertical asymmetry of a forelimb grade, metres. */
export function headQuadrupedLamenessArchetype(
  grade: AutoMovieArchetypeQuadrupedLameness.Grade,
): number {
  return 0.006 * multipleQuadrupedLameness(grade);
}
