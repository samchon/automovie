import { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";

export function timingQuadrupedGaitArchetype(
  species: AutoMovieArchetypeQuadrupedGait.ClockSource,
  gait: AutoMovieArchetypeQuadrupedGait.Gait,
  speed: number,
  tempo: number = 0,
  withers: number = species.table.reference,
): AutoMovieArchetypeQuadrupedGait.ITiming {
  return AutoMovieArchetypeQuadrupedGait.prepareTiming(species, gait, tempo, withers)(speed);
}
