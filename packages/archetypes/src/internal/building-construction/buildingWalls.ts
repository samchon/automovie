import { AutoMovieEnginePlanarGeometry } from "@automovie/engine";
import type { IAutoMovieProfilePoint } from "@automovie/interface";
import type { IAutoMovieArchetypeEnvironmentBuildingPoint } from "../../environments/IAutoMovieArchetypeEnvironmentBuildingPoint";
import type { IBuildingPlansLevel } from "./IBuildingPlansLevel";

import type { IBuildingWallsWall } from "./IBuildingWallsWall";

/**
 * Split room edges at incident endpoints, identify shared walls, and bind each
 * opening.
 *
 * The canonical ring windings put room interiors to the left of their own
 * directed edges. Canonical segment direction makes coincident sections from
 * two room rings share one wall irrespective of declaration order.
 */
export function buildingWalls(
  level: IBuildingPlansLevel,
): IBuildingWallsWall[] {
  const points: Map<string, IAutoMovieProfilePoint> = new Map();
  for (const room of level.rooms)
    for (const point of room.region.region.points)
      points.set(pointKey(point), point);
  const walls: Map<string, IBuildingWallsWall> = new Map();
  for (const room of level.rooms)
    for (const ring of room.region.rings)
      for (let index: number = 0; index < ring.length; ++index) {
        const a: IAutoMovieProfilePoint = ring[index]!;
        const b: IAutoMovieProfilePoint = ring[(index + 1) % ring.length]!;
        const forward: boolean = compare(a, b) < 0;
        const cuts: IAutoMovieProfilePoint[] = [...points.values()]
          .filter((point: IAutoMovieProfilePoint): boolean =>
            AutoMovieEnginePlanarGeometry.pointOnSegment(point, a, b),
          )
          .sort(compare);
        for (let cut: number = 1; cut < cuts.length; ++cut) {
          const from: IAutoMovieProfilePoint = cuts[cut - 1]!;
          const to: IAutoMovieProfilePoint = cuts[cut]!;
          const key: string = `${pointKey(from)}:${pointKey(to)}`;
          let wall: IBuildingWallsWall | undefined = walls.get(key);
          if (wall === undefined) {
            wall = { key, from, to, left: null, right: null, openings: [] };
            walls.set(key, wall);
          }
          const side: "left" | "right" = forward ? "left" : "right";
          if (wall[side] !== null)
            throw new Error(
              `level "${level.id}" rooms "${wall[side]}" and "${room.id}" occupy the same side of wall "${key}"`,
            );
          wall[side] = room.id;
        }
      }
  const wallsInOrder: IBuildingWallsWall[] = [...walls.values()];
  for (const opening of level.openings) {
    const { from, to } = opening.between;
    const candidates: IBuildingWallsWall[] = wallsInOrder.filter(
      (wall: IBuildingWallsWall): boolean =>
        ((from === wall.left && to === wall.right) ||
          (from === wall.right && to === wall.left)) &&
        (opening.edge === undefined ||
          (matches(wall.from, opening.edge.from) &&
            matches(wall.to, opening.edge.to)) ||
          (matches(wall.from, opening.edge.to) &&
            matches(wall.to, opening.edge.from))),
    );
    if (candidates.length !== 1)
      throw new Error(
        `level "${level.id}" opening "${opening.id}" must name one wall segment; found ${candidates.length}`,
      );
    const wall: IBuildingWallsWall = candidates[0]!;
    wall.openings.push({ opening, turn: from === wall.left });
  }
  return wallsInOrder;
}

/**
 * Order a straight segment by X then Z, preserving exact authored point
 * identities.
 */
function compare(a: IAutoMovieProfilePoint, b: IAutoMovieProfilePoint): number {
  return a.x - b.x || a.y - b.y;
}

/**
 * Make the normalized key; JSON numeric spellings collapse negative zero.
 */
function pointKey(point: IAutoMovieProfilePoint): string {
  return `${point.x},${point.y}`;
}

/**
 * Check whether an authored endpoint exactly names the already-admitted wall
 * endpoint.
 */
function matches(
  point: IAutoMovieProfilePoint,
  pair: IAutoMovieArchetypeEnvironmentBuildingPoint,
): boolean {
  return point.x === pair.x && point.y === pair.z;
}
