import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { prepareTimingQuadrupedGaitArchetype } from "./prepareTimingQuadrupedGaitArchetype";

/** Samples the admitted clock at a speed within its inclusive range. */
export function timingQuadrupedGaitArchetype(
  species: AutoMovieArchetypeQuadrupedGait.ClockSource,
  gait: AutoMovieArchetypeQuadrupedGait.Gait,
  speed: number,
  tempo: number = 0,
  withers: number = species.table.reference,
): AutoMovieArchetypeQuadrupedGait.ITiming {
  return prepareTimingQuadrupedGaitArchetype(species, gait, tempo, withers)(
    speed,
  );
}
