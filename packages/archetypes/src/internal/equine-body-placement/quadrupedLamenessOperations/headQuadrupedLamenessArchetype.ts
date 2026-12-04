import type { AutoMovieArchetypeQuadrupedLameness } from "../../../animals/AutoMovieArchetypeQuadrupedLameness";

import { multiple } from "./multiple";

export function headQuadrupedLamenessArchetype(grade: AutoMovieArchetypeQuadrupedLameness.Grade): number {
  return 0.006 * multiple(grade);
}
