import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { of } from "../../rigid-transforms/transform/of";
import { axisAngle } from "../../rotation/quaternion/axisAngle";
import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IBuildingStoreyPlan } from "./IBuildingStoreyPlan";
import type { IBuildingWall } from "./IBuildingWall";
import type { IBuildingWallFaces } from "./IBuildingWallFaces";
import type { IBuildingWallSpan } from "./IBuildingWallSpan";
import { cleanBuildingRing } from "./cleanBuildingRing";

/**
 * Divide a joined wall into the straight stretch that openings are cut in and
 * the mitred pieces at its ends.
 *
 * @param plan The storey.
 * @param wall The wall.
 * @param faces Its joined faces.
 * @param elevation Height of the storey's floor, metres.
 */
export function spanBuildingWall(
  plan: IBuildingStoreyPlan,
  wall: IBuildingWall,
  faces: IBuildingWallFaces,
  elevation: number,
): IBuildingWallSpan {
  const origin: IAutoMoviePlanarPoint = plan.points[wall.from]!;
  const end: IAutoMoviePlanarPoint = plan.points[wall.to]!;
  const length: number = Math.hypot(end.x - origin.x, end.y - origin.y);
  const x: number = (end.x - origin.x) / length;
  const y: number = (end.y - origin.y) / length;
  const along = (point: IAutoMoviePlanarPoint): number =>
    (point.x - origin.x) * x + (point.y - origin.y) * y;
  const half: number = wall.thickness / 2;
  const sides = [
    { z: half, from: along(faces.left.from), to: along(faces.left.to) },
    { z: -half, from: along(faces.right.from), to: along(faces.right.to) },
  ];
  const from: number = Math.max(0, sides[0]!.from, sides[1]!.from);
  const to: number = Math.min(length, sides[0]!.to, sides[1]!.to);
  const stretch: IBuildingWallSpan["stretch"] =
    to - from > ENVIRONMENT_TOUCH ? { from, to } : null;
  // Each half of an end, between the centre line and one face, is convex.
  const areas: IAutoMoviePlanarPoint[][] = sides.flatMap(
    (side): IAutoMoviePlanarPoint[][] =>
      stretch === null
        ? [
            [
              { x: 0, y: 0 },
              { x: side.from, y: side.z },
              { x: side.to, y: side.z },
              { x: length, y: 0 },
            ],
          ]
        : [
            [
              { x: 0, y: 0 },
              { x: side.from, y: side.z },
              { x: from, y: side.z },
              { x: from, y: 0 },
            ],
            [
              { x: length, y: 0 },
              { x: side.to, y: side.z },
              { x: to, y: side.z },
              { x: to, y: 0 },
            ],
          ],
  );
  return {
    frame: of(
      { x: origin.x, y: elevation, z: origin.y },
      axisAngle({ x: 0, y: 1, z: 0 }, Math.atan2(-y, x) / DEG2RAD),
    ),
    length,
    stretch,
    ends: areas
      .map(cleanBuildingRing)
      .filter((ring: IAutoMoviePlanarPoint[]): boolean => ring.length >= 3),
  };
}
