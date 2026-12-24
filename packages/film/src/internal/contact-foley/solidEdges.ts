import type { IAutoMovieRigSolid } from "@automovie/interface";

import type { ContactEdges } from "./ContactEdges";
import { boxEdges } from "./boxEdges";

/**
 * The edges of a solid in its own axes.
 *
 * @returns Null for ground, which has no size of its own.
 */
export function solidEdges(solid: IAutoMovieRigSolid): ContactEdges | null {
  switch (solid.kind) {
    case "terrain":
      return null;
    case "sphere":
      return boxEdges({ x: 2 * solid.radius, y: 2 * solid.radius, z: 2 * solid.radius });
    case "capsule":
      return boxEdges({ x: 2 * solid.radius, y: 2 * (solid.halfLength + solid.radius), z: 2 * solid.radius });
    case "cylinder":
      return boxEdges({ x: 2 * solid.radius, y: 2 * solid.halfLength, z: 2 * solid.radius });
    case "box":
      return boxEdges({ x: 2 * solid.halfExtents.x, y: 2 * solid.halfExtents.y, z: 2 * solid.halfExtents.z });
    case "hull":
      return boxEdges({
        x: spanOf(solid.points.map(({ x }): number => x)),
        y: spanOf(solid.points.map(({ y }): number => y)),
        z: spanOf(solid.points.map(({ z }): number => z)),
      });
    case "mesh":
      return boxEdges({
        x: spanOf(solid.positions.filter((_, i): boolean => i % 3 === 0)),
        y: spanOf(solid.positions.filter((_, i): boolean => i % 3 === 1)),
        z: spanOf(solid.positions.filter((_, i): boolean => i % 3 === 2)),
      });
  }
}

/** The way from the least to the greatest of some values, or 0 of none. */
function spanOf(values: Iterable<number>): number {
  let [least, greatest]: [number, number] = [Infinity, -Infinity];
  for (const value of values) [least, greatest] = [Math.min(least, value), Math.max(greatest, value)];
  return Math.max(0, greatest - least);
}
