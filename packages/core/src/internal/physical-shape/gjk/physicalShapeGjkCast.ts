import type { AutoMovieCorePhysicsGjkTypes } from "../../../physics/collision/AutoMovieCorePhysicsGjkTypes";

/**
 * Convex solid a shape sweeps between two placements.
 *
 * Both placements' core points, widened by the larger radius plus `stray`,
 * the most any point strays from its straight chord, in metres.
 */
export function physicalShapeGjkCast(
  from: AutoMovieCorePhysicsGjkTypes.ISolid,
  to: AutoMovieCorePhysicsGjkTypes.ISolid,
  stray: number,
): AutoMovieCorePhysicsGjkTypes.ISolid {
  return {
    points: [...from.points, ...to.points],
    radius: Math.max(from.radius, to.radius) + stray,
  };
}
