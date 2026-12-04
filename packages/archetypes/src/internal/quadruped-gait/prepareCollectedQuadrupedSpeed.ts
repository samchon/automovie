import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";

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
  if (parent === undefined) return (speed) => speed;
  const own: ICollectedQuadrupedSpeedOwn =
    AutoMovieArchetypeQuadrupedGait.range(species, gait, withers);
  const from: ICollectedQuadrupedSpeedFrom =
    AutoMovieArchetypeQuadrupedGait.range(species, parent, withers);
  return (speed) => speed > own.maximum && speed <= from.maximum
    ? own.maximum
    : speed;
}

interface ICollectedQuadrupedSpeedOwn {
  minimum: number;
  maximum: number;
}

interface ICollectedQuadrupedSpeedFrom {
  minimum: number;
  maximum: number;
}
