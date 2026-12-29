import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaceRelation } from "./IPlaceRelation";
import { placePath } from "./placePath";

/** The floor of a space on which a point may walk, square metres. */
export function relateClearArea(path: readonly string[]): IPlaceRelation {
  return {
    name: `clear area of ${placePath(path)}`,
    read: ({ compiler, environment }) => {
      const spaceId = environment?.spaces.find(
        (space) => placePath(space.path) === placePath(path),
      )?.id;
      if (!environment || spaceId === undefined) return null;
      // A body without a size keeps the measure free of a length of its own.
      const walkable = compiler.environment.walkable({
        environment,
        spaceId,
        agent: { radius: 0, height: 0 },
      }).value;
      if (!walkable) return null;
      const value: number = walkable.regions.reduce(
        (sum, { boundary, holes }) =>
          sum + areaOf(boundary) - holes.reduce((all, hole) => all + areaOf(hole), 0),
        0,
      );
      return [{ value, power: 2 }];
    },
  };
}

/** Area of a flat ring in space, by Newell's sum. */
function areaOf(ring: readonly IAutoMovieVector3[]): number {
  let [x, y, z]: [number, number, number] = [0, 0, 0];
  for (const [i, a] of ring.entries()) {
    const b: IAutoMovieVector3 = ring[(i + 1) % ring.length]!;
    x += (a.y - b.y) * (a.z + b.z);
    y += (a.z - b.z) * (a.x + b.x);
    z += (a.x - b.x) * (a.y + b.y);
  }
  return Math.sqrt(x * x + y * y + z * z) / 2;
}
