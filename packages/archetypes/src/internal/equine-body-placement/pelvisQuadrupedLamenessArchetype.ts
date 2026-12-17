import type { AutoMovieArchetypeQuadrupedLameness } from "../../animals/domestic/AutoMovieArchetypeQuadrupedLameness";
import { multipleQuadrupedLameness } from "./multipleQuadrupedLameness";

/** The pelvis's vertical asymmetry of a hindlimb grade, metres. */
export function pelvisQuadrupedLamenessArchetype(
  grade: AutoMovieArchetypeQuadrupedLameness.Grade,
): number {
  return 0.003 * multipleQuadrupedLameness(grade);
}
