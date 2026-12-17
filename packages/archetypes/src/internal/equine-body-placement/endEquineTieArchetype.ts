import type { AutoMovieArchetypeEquineTie } from "../../animals/equine/AutoMovieArchetypeEquineTie";

/** The film second a phase ends. */
export function endEquineTieArchetype(
  phase: AutoMovieArchetypeEquineTie.IPhase,
): number {
  return phase.from + phase.carry + phase.wraps * phase.wrap;
}
