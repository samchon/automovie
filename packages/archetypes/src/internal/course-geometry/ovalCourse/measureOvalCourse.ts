import type { AutoMovieArchetypeOval } from "../../../core/AutoMovieArchetypeOval";

/** Measure one lap along the reference rail through two straights and two semicircles. */
export function measureOvalCourse(oval: AutoMovieArchetypeOval.IOval): number {
  return 2 * oval.straight + 2 * Math.PI * oval.radius;
}
