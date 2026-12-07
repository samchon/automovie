import type { AutoMovieEnginePhysicsGjkTypes } from "../../../physics/AutoMovieEnginePhysicsGjkTypes";

/**
 * Convex solid a shape sweeps between two placements.
 *
 * Both placements' core points, widened by the larger radius plus `stray`,
 * the most any point strays from its straight chord, in metres.
 */
export function physicalShapeGjkCast(
  from: AutoMovieEnginePhysicsGjkTypes.ISolid,
  to: AutoMovieEnginePhysicsGjkTypes.ISolid,
  stray: number,
): AutoMovieEnginePhysicsGjkTypes.ISolid {
  return {
    points: [...from.points, ...to.points],
    radius: Math.max(from.radius, to.radius) + stray,
  };
}
