import type { AutoMovieArchetypeOval } from "../../../core/AutoMovieArchetypeOval";

export function measureOvalCourse(oval: AutoMovieArchetypeOval.IOval): number {
  return 2 * oval.straight + 2 * Math.PI * oval.radius;
}
