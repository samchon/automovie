import type {
  IAutoMovieEnvironmentWallReference,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";

import { pointOnSegment } from "../../planar-outline/pointOnSegment";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import type { IBuildingRoomPlan } from "./IBuildingRoomPlan";
import type { IBuildingStoreyPlan } from "./IBuildingStoreyPlan";
import type { IBuildingWall } from "./IBuildingWall";

/**
 * The walls that a reference names by what lies on their two sides, and by the
 * edge they lie on when it states one.
 *
 * @param plan The storey.
 * @param reference The two sides.
 * @param path Where the building states it.
 * @param report Takes a finding on an unknown room, or on no such wall.
 * @returns Indexes of the walls; empty after a finding.
 */
export function findBuildingWalls(
  plan: IBuildingStoreyPlan,
  reference: IAutoMovieEnvironmentWallReference,
  path: string,
  report: (finding: IEnvironmentFinding) => void,
): number[] {
  const { from, to, edge } = reference;
  const rooms: string[] = plan.rooms.map(
    ({ id }: IBuildingRoomPlan): string => id,
  );
  const unknown: (readonly [string, string])[] = [];
  if (!rooms.includes(from)) unknown.push(["from", from]);
  if (to !== null && !rooms.includes(to)) unknown.push(["to", to]);
  for (const [side, room] of unknown)
    report({
      kind: "parameter",
      axis: `${path}.${side}`,
      value: room,
      reason: `the storey has no room "${room}"`,
      fix: "name one of its rooms",
      feasible: { kind: "alternatives", values: rooms },
    });
  if (unknown.length !== 0) return [];
  let ends: IAutoMoviePlanarPoint[] | null = null;
  if (edge !== undefined) {
    let located: boolean = true;
    for (const [end, point] of [
      ["from", edge.from],
      ["to", edge.to],
    ] as const)
      for (const [axis, value] of [
        ["x", point.x],
        ["z", point.z],
      ] as const)
        if (
          !admitEnvironmentNumber(
            `${path}.edge.${end}.${axis}`,
            value,
            { minimum: null, maximum: null, unit: "m" },
            report,
          )
        )
          located = false;
    if (!located) return [];
    ends = [edge.from, edge.to].map(
      ({ x, z }): IAutoMoviePlanarPoint => ({ x, y: z }),
    );
  }
  const found: number[] = plan.walls.flatMap(
    (wall: IBuildingWall, at: number): number[] => {
      const beside: boolean =
        (wall.left === from && wall.right === to) ||
        (wall.right === from && wall.left === to);
      const along: boolean =
        ends === null ||
        [wall.from, wall.to].every((end: number): boolean =>
          pointOnSegment(plan.points[end]!, ends[0]!, ends[1]!),
        );
      return beside && along ? [at] : [];
    },
  );
  if (found.length === 0)
    report({
      kind: "parameter",
      axis: path,
      value: reference,
      reason: `no wall stands between "${from}" and ${to === null ? "the outdoors" : `"${to}"`}${edge === undefined ? "" : " on that edge"}`,
      fix: "name two sides of one wall",
    });
  return found;
}
