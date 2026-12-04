import type { AutoMovieArchetypeQuadrupedLameness } from "../../../animals/AutoMovieArchetypeQuadrupedLameness";

import { multiple } from "./multiple";

export function pelvisQuadrupedLamenessArchetype(grade: AutoMovieArchetypeQuadrupedLameness.Grade): number {
  return 0.003 * multiple(grade);
}
