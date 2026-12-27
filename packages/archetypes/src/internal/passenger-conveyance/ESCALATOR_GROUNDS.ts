import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";

/** The sites that a body walks over, from the lower floor to the upper one. */
export const ESCALATOR_GROUNDS: readonly AutoMovieArchetypeEscalator.Ground[] = [
  "lowerLanding",
  "lowerRun",
  "lowerBend",
  "incline",
  "upperBend",
  "upperRun",
  "upperLanding",
];
