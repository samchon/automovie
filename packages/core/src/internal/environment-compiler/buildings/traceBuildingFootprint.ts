import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { measurePlanarArea } from "../../planar-area/measurePlanarArea";
import type { IBuildingStoreyPlan } from "./IBuildingStoreyPlan";
import type { IBuildingWall } from "./IBuildingWall";
import type { IBuildingWallFaces } from "./IBuildingWallFaces";
import { cleanBuildingRing } from "./cleanBuildingRing";

/**
 * The outer rings of a storey's separate parts, along the outdoor faces of its
 * walls, counterclockwise. Courtyards are inside them.
 *
 * @param plan The storey.
 * @param faces The joined faces of its walls.
 */
export function traceBuildingFootprint(
  plan: IBuildingStoreyPlan,
  faces: readonly IBuildingWallFaces[],
): IAutoMoviePlanarPoint[][] {
  const { points, walls } = plan;
  // Each outdoor wall, in the direction that has the building on its left.
  const open: Map<number, { from: number; to: number; face: IAutoMoviePlanarPoint[] }> =
    new Map();
  for (const [at, wall] of walls.entries()) {
    if (wall.left !== null && wall.right !== null) continue;
    const { left, right } = faces[at]!;
    open.set(
      at,
      wall.right === null
        ? { from: wall.from, to: wall.to, face: [right.from, right.to] }
        : { from: wall.to, to: wall.from, face: [left.to, left.from] },
    );
  }
  const rings: IAutoMoviePlanarPoint[][] = [];
  while (open.size !== 0) {
    const ring: IAutoMoviePlanarPoint[] = [];
    let at: number | undefined = open.keys().next().value;
    while (at !== undefined) {
      const { to, face }: { to: number; face: IAutoMoviePlanarPoint[] } =
        open.get(at)!;
      open.delete(at);
      ring.push(...face);
      at = turn(at, to);
    }
    if (measurePlanarArea(ring) > 0) rings.push(cleanBuildingRing(ring));
  }
  return rings;

  /** The first outdoor wall counterclockwise from the one that ends here. */
  function turn(arrived: number, corner: number): number | undefined {
    const back: number = heading(walls[arrived]!, corner);
    let best: number | undefined;
    let least: number = Infinity;
    for (const [at, { from }] of open) {
      if (from !== corner) continue;
      const angle: number =
        (heading(walls[at]!, corner) - back + 2 * Math.PI) % (2 * Math.PI);
      if (angle < least) {
        least = angle;
        best = at;
      }
    }
    return best;
  }

  /** The direction in which a wall leaves one of its corners, radians. */
  function heading(wall: IBuildingWall, corner: number): number {
    const origin: IAutoMoviePlanarPoint = points[corner]!;
    const other: IAutoMoviePlanarPoint =
      points[wall.from === corner ? wall.to : wall.from]!;
    return Math.atan2(other.y - origin.y, other.x - origin.x);
  }
}
