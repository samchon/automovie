import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentRoomSide } from "../IEnvironmentRoomSide";
import type { IBuildingRoomFloor } from "./IBuildingRoomFloor";
import type { IBuildingRoomPlan } from "./IBuildingRoomPlan";
import type { IBuildingStoreyPlan } from "./IBuildingStoreyPlan";
import type { IBuildingWall } from "./IBuildingWall";
import type { IBuildingWallFaces } from "./IBuildingWallFaces";
import type { IBuildingWallUse } from "./IBuildingWallUse";
import { cleanBuildingRing } from "./cleanBuildingRing";

/**
 * Follow a room's joined walls round it, once for its share of the slabs and
 * once for its free floor.
 *
 * @param plan The storey.
 * @param faces The joined faces of its walls.
 * @param room The room.
 */
export function layBuildingRoom(
  plan: IBuildingStoreyPlan,
  faces: readonly IBuildingWallFaces[],
  room: IBuildingRoomPlan,
): IBuildingRoomFloor {
  const slab: IAutoMoviePlanarPoint[][] = [];
  const sides: IEnvironmentRoomSide[][] = [];
  for (const ring of room.rings) {
    const border: IAutoMoviePlanarPoint[] = [];
    const inner: IEnvironmentRoomSide[] = [];
    const last: IBuildingWallUse = ring[ring.length - 1]!;
    let before: IWay = follow(last);
    for (const use of ring) {
      const way: IWay = follow(use);
      // The corner lies between two outer faces that other walls part.
      if (!meets(before.border.to, way.border.from)) border.push(way.start);
      border.push(way.border.from, way.border.to);
      if (!meets(before.side.to, way.side.from))
        inner.push({ edge: use.edge, from: before.side.to, to: way.side.from });
      inner.push({ edge: use.edge, ...way.side });
      before = way;
    }
    slab.push(cleanBuildingRing(border));
    sides.push(mergeSides(inner));
  }
  return { slab, sides };

  function follow({ wall: at, forward }: IBuildingWallUse): IWay {
    const wall: IBuildingWall = plan.walls[at]!;
    const { left, right } = faces[at]!;
    const centre: ILine = {
      from: plan.points[wall.from]!,
      to: plan.points[wall.to]!,
    };
    const shared: boolean = wall.left !== null && wall.right !== null;
    const [side, far] = forward ? [left, right] : [right, left];
    const way = (line: ILine): ILine =>
      forward ? line : { from: line.to, to: line.from };
    return {
      start: way(centre).from,
      border: way(shared ? centre : far),
      side: way(side),
    };
  }
}

/** Join faces of one edge that run on in one line. */
function mergeSides(sides: readonly IEnvironmentRoomSide[]): IEnvironmentRoomSide[] {
  const merged: IEnvironmentRoomSide[] = [];
  for (const side of sides) {
    const last: IEnvironmentRoomSide | undefined = merged[merged.length - 1];
    if (last !== undefined && continues(last, side))
      merged[merged.length - 1] = { ...last, to: side.to };
    else merged.push(side);
  }
  const first: IEnvironmentRoomSide = merged[0]!;
  const last: IEnvironmentRoomSide = merged[merged.length - 1]!;
  if (merged.length > 1 && continues(last, first)) {
    merged.pop();
    merged[0] = { ...first, from: last.from };
  }
  return merged;
}

/** Whether the second side runs on from the first in its direction. */
function continues(first: IEnvironmentRoomSide, second: IEnvironmentRoomSide): boolean {
  if (first.edge !== second.edge) return false;
  const x: number = first.to.x - first.from.x;
  const y: number = first.to.y - first.from.y;
  const u: number = second.to.x - second.from.x;
  const v: number = second.to.y - second.from.y;
  return (
    x * u + y * v > 0 &&
    Math.abs(x * v - y * u) <= ENVIRONMENT_TOUCH * Math.hypot(x, y)
  );
}

function meets(left: IAutoMoviePlanarPoint, right: IAutoMoviePlanarPoint): boolean {
  return (
    Math.hypot(left.x - right.x, left.y - right.y) <= ENVIRONMENT_TOUCH
  );
}

interface ILine {
  readonly from: IAutoMoviePlanarPoint;
  readonly to: IAutoMoviePlanarPoint;
}

/** One wall on a room's way round. */
interface IWay {
  /** The corner where it starts. */
  readonly start: IAutoMoviePlanarPoint;

  /** Where the room's share of the slabs ends. */
  readonly border: ILine;

  /** Its face in the room. */
  readonly side: ILine;
}
