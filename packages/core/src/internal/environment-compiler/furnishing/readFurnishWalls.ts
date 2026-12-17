import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { of } from "../../rigid-transforms/transform/of";
import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { axisAngle } from "../../rotation/quaternion/axisAngle";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentRoom } from "../IEnvironmentRoom";
import type { IEnvironmentRoomSide } from "../IEnvironmentRoomSide";
import type { IFurnishWall } from "./IFurnishWall";

/**
 * The edges of a room by their names.
 *
 * The faces of one edge are parallel. Where its wall grows thicker, a short step
 * across joins two of them, and no piece stands against that.
 */
export function readFurnishWalls(
  room: IEnvironmentRoom,
): ReadonlyMap<string, IFurnishWall> {
  const edges: Map<string, IEnvironmentRoomSide[]> = new Map();
  for (const side of [room.outer, ...room.holes].flat())
    edges.set(side.edge, [...(edges.get(side.edge) ?? []), side]);
  return new Map(
    [...edges].map(([edge, sides]): [string, IFurnishWall] => [
      edge,
      readWall(edge, sides),
    ]),
  );
}

function readWall(
  edge: string,
  sides: readonly IEnvironmentRoomSide[],
): IFurnishWall {
  const { from: origin, to: end }: IEnvironmentRoomSide = sides.reduce(
    (longest, side) => (measure(side) > measure(longest) ? side : longest),
  );
  const length: number = Math.hypot(end.x - origin.x, end.y - origin.y);
  const x: number = (end.x - origin.x) / length;
  const z: number = (end.y - origin.y) / length;
  const along = (point: IAutoMoviePlanarPoint): number =>
    (point.x - origin.x) * x + (point.y - origin.y) * z;
  const across = (point: IAutoMoviePlanarPoint): number =>
    (point.y - origin.y) * x - (point.x - origin.x) * z;
  const faces: IFurnishWall.IFace[] = sides
    .map(
      ({ from, to }): IFurnishWall.IFace => ({
        from: along(from),
        to: along(to),
        depth: across(from),
      }),
    )
    .filter(
      (face, at): boolean =>
        face.to - face.from > ENVIRONMENT_TOUCH &&
        Math.abs(across(sides[at]!.to) - face.depth) <= ENVIRONMENT_TOUCH,
    );
  const start: number = Math.min(...faces.map((face): number => face.from));
  return {
    edge,
    frame: of(
      { x: origin.x + x * start, y: 0, z: origin.y + z * start },
      // The room lies to the left of the way, at (-z, x).
      axisAngle({ x: 0, y: 1, z: 0 }, Math.atan2(-z, x) / DEG2RAD),
    ),
    length: Math.max(...faces.map((face): number => face.to)) - start,
    faces: faces.map(
      (face): IFurnishWall.IFace => ({
        from: face.from - start,
        to: face.to - start,
        depth: face.depth,
      }),
    ),
  };
}

function measure({ from, to }: IEnvironmentRoomSide): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}
