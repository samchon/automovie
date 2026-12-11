import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { admitTimingQuadrupedGaitArchetype } from "./admitTimingQuadrupedGaitArchetype";

/** Read an authored gait and speed, preserving the original clock findings. */
export function readTimingQuadrupedGaitArchetype(
  species: AutoMovieArchetypeQuadrupedGait.ClockSource,
  gait: AutoMovieArchetypeQuadrupedGait.Gait,
  speed: number,
  tempo: number = 0,
  withers: number = species.table.reference,
): AutoMovieArchetype.IAdmission<AutoMovieArchetypeQuadrupedGait.ITiming> {
  const prepared = admitTimingQuadrupedGaitArchetype(species, gait, tempo, withers);
  if (!prepared.success) return prepared;
  const clock = prepared.value;
  return clock.contains(speed)
    ? { success: true, value: clock.sample(speed) }
    : { success: false, value: null, errors: [clock.finding(speed)] };
}
