import { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";

/** Samples the admitted clock at a speed within its inclusive range. */
export function timingQuadrupedGaitArchetype(
  species: AutoMovieArchetypeQuadrupedGait.ClockSource,
  gait: AutoMovieArchetypeQuadrupedGait.Gait,
  speed: number,
  tempo: number = 0,
  withers: number = species.table.reference,
): AutoMovieArchetypeQuadrupedGait.ITiming {
  return AutoMovieArchetypeQuadrupedGait.prepareTiming(species, gait, tempo, withers)(speed);
}
