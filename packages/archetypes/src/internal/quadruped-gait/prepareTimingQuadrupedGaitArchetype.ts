import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import type { IAutoMovieArchetypeError } from "@automovie/interface";
import { admitTimingQuadrupedGaitArchetype } from "./admitTimingQuadrupedGaitArchetype";

/** Read a prepared gait clock whose callers already constrain its domain. */
export function prepareTimingQuadrupedGaitArchetype(
  species: AutoMovieArchetypeQuadrupedGait.ClockSource,
  gait: AutoMovieArchetypeQuadrupedGait.Gait,
  tempo: number = 0,
  withers: number = species.table.reference,
): (speed: number) => AutoMovieArchetypeQuadrupedGait.ITiming {
  const prepared = admitTimingQuadrupedGaitArchetype(species, gait, tempo, withers);
  if (!prepared.success) throw { ...prepared.errors[0]!, path: prepared.errors[0]!.axis };
  const clock = prepared.value;
  return (speed: number): AutoMovieArchetypeQuadrupedGait.ITiming => {
    if (!clock.contains(speed)) {
      const finding: IAutoMovieArchetypeError = clock.finding(speed);
      throw { ...finding, path: finding.axis };
    }
    return clock.sample(speed);
  };
}
