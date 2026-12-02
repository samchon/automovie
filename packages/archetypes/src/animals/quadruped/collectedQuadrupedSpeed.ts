import type { AutoMovieArchetypeQuadruped } from "../AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedGait } from "../AutoMovieArchetypeQuadrupedGait";

/*
 * The speed a collected explicit gait's clock is read at: the speed inside
 * its declared domain, and its fastest row while the horse is still above it
 * but inside the parent gait's domain it is being collected out of.
 * Parameter species: The ride's species and selected table.
 * Parameter gait: The committed gait.
 * Parameter speed: The trajectory speed, metres per second.
 * Parameter withers: The animal's withers height, metres.
 * Returns: The speed to read the strict table at; unchanged when no
 * collection rule applies, so the strict reader still refuses.
 */
export function collectedQuadrupedSpeed(
  species: AutoMovieArchetypeQuadruped.ISpecies,
  gait: AutoMovieArchetypeQuadrupedGait.Gait,
  speed: number,
  withers: number,
): number {
  return prepareCollectedQuadrupedSpeed(species, gait, withers)(speed);
}

/* Prepare the collected gait's fixed own and parent range. */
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
  return (speed) => speed > own.maximum && speed <= from.maximum ? own.maximum : speed;
}

interface ICollectedQuadrupedSpeedOwn {
  minimum: number;
  maximum: number;
}

interface ICollectedQuadrupedSpeedFrom {
  minimum: number;
  maximum: number;
}
