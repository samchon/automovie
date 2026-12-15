import type { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { rangeQuadrupedGaitArchetype } from "./rangeQuadrupedGaitArchetype";

/**
 * Prepare a collected gait's speed range and its parent gait's range.
 *
 * The reader caps a speed still inside the parent range at the collected
 * gait's maximum. The strict gait reader handles speeds outside both ranges.
 */
export function prepareCollectedQuadrupedSpeed(
  species: AutoMovieArchetypeQuadruped.ISpecies,
  gait: AutoMovieArchetypeQuadrupedGait.Gait,
  withers: number,
): (speed: number) => number {
  const parent: AutoMovieArchetypeQuadrupedGait.Gait | undefined =
    species.table.collected?.[gait];
  if (parent === undefined) return (speed: number): number => speed;
  const own: AutoMovieArchetypeQuadrupedGait.IRangeResult =
    rangeQuadrupedGaitArchetype(species, gait, withers);
  const from: AutoMovieArchetypeQuadrupedGait.IRangeResult =
    rangeQuadrupedGaitArchetype(species, parent, withers);
  return (speed: number): number =>
    speed > own.maximum && speed <= from.maximum ? own.maximum : speed;
}
