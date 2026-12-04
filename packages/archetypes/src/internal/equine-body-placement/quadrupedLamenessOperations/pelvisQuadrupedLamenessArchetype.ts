import type { AutoMovieArchetypeQuadrupedLameness } from "../../../animals/AutoMovieArchetypeQuadrupedLameness";

import { multiple } from "./multiple";

/** The pelvis's vertical asymmetry of a hindlimb grade, metres. */
export function pelvisQuadrupedLamenessArchetype(grade: AutoMovieArchetypeQuadrupedLameness.Grade): number {
  return 0.003 * multiple(grade);
}
