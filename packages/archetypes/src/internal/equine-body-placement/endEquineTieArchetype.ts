import type { AutoMovieArchetypeEquineTie } from "../../animals/AutoMovieArchetypeEquineTie";

export function endEquineTieArchetype(phase: AutoMovieArchetypeEquineTie.IPhase): number {
  return phase.from + phase.carry + phase.wraps * phase.wrap;
}
