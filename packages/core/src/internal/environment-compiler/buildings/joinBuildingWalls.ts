import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { polygonsOverlap } from "../../planar-outline/polygonsOverlap";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IBuildingStoreyPlan } from "./IBuildingStoreyPlan";
import type { IBuildingWall } from "./IBuildingWall";
import type { IBuildingWallFaces } from "./IBuildingWallFaces";

/**
 * Mitre the walls of a storey at every corner.
 *
 * Ports `miterAdjacentWalls` and the sort before it in
 * `calculateJunctionIntersections` of pascalorg/editor `d1a23f1`
 * (`packages/core/src/systems/wall/wall-mitering.ts`, MIT, Copyright (c) 2026
 * Pascal Group Inc.): round a corner, the left face of each wall ends where it
 * meets the right face of the next, and faces in line end square. Directions are
 * unit vectors here. That source ends a corner beyond its limit square, which
 * makes two solids overlap, so such a corner is refused.
 *
 * @param plan The storey.
 * @param path Where the building states it.
 * @param report Takes the findings.
 * @returns The faces of each wall, or `null` after a finding.
 */
export function joinBuildingWalls(
  plan: IBuildingStoreyPlan,
  path: string,
  report: (finding: IEnvironmentFinding) => void,
): IBuildingWallFaces[] | null {
  const { points, walls } = plan;
  let refused: boolean = false;
  const refuse = (finding: IEnvironmentFinding): void => {
    refused = true;
    report(finding);
  };
  const legs: ILeg[][] = points.map((): ILeg[] => []);
  const ends: IEnds[][] = walls.map((wall: IBuildingWall, at: number): IEnds[] =>
    [true, false].map((first: boolean): IEnds => {
      const corner: number = first ? wall.from : wall.to;
      const origin: IAutoMoviePlanarPoint = points[corner]!;
      const other: IAutoMoviePlanarPoint = points[first ? wall.to : wall.from]!;
      const length: number = Math.hypot(other.x - origin.x, other.y - origin.y);
      const x: number = (other.x - origin.x) / length;
      const y: number = (other.y - origin.y) / length;
      const half: number = wall.thickness / 2;
      const square: IEnds = {
        left: { x: origin.x - y * half, y: origin.y + x * half },
        right: { x: origin.x + y * half, y: origin.y - x * half },
      };
      legs[corner]!.push({
        wall: at,
        key: wall.key,
        x,
        y,
        half,
        ends: square,
      });
      return square;
    }),
  );
  for (const [corner, meeting] of legs.entries()) {
    meeting.sort((a: ILeg, b: ILeg): number => {
      const angle: number = Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x);
      if (angle !== 0) return angle;
      return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
    });
    const at: IAutoMoviePlanarPoint = points[corner]!;
    for (const [index, leg] of meeting.entries()) {
      const next: ILeg = meeting[(index + 1) % meeting.length]!;
      const cross: number = leg.x * next.y - leg.y * next.x;
      if (Math.abs(cross) < PARALLEL) continue;
      // Along `leg`, where its left face meets the right face of `next`.
      const along: number =
        (next.half + leg.half * (leg.x * next.x + leg.y * next.y)) / cross;
      const meet: IAutoMoviePlanarPoint = {
        x: at.x - leg.y * leg.half + leg.x * along,
        y: at.y + leg.x * leg.half + leg.y * along,
      };
      const away: number = Math.hypot(meet.x - at.x, meet.y - at.y);
      const limit: number = MITRE_LIMIT * Math.max(leg.half, next.half);
      if (away > limit) {
        refuse({
          kind: "parameter",
          axis: `${path}.rooms`,
          value: away,
          reason: `the walls ${walls[leg.wall]!.key} and ${walls[next.wall]!.key} meet at so sharp an angle that their faces join ${away} m from the corner, beyond ${limit} m`,
          fix: "open the angle or give the walls one thickness",
        });
        continue;
      }
      leg.ends.left = meet;
      next.ends.right = meet;
    }
  }
  if (refused) return null;

  const faces: IBuildingWallFaces[] = ends.map(
    ([first, second]: IEnds[]): IBuildingWallFaces => ({
      // Seen from its second corner, the wall's left side is the right one.
      left: { from: first!.left, to: second!.right },
      right: { from: first!.right, to: second!.left },
    }),
  );
  const areas: IAutoMoviePlanarPoint[][] = faces.map(
    ({ left, right }: IBuildingWallFaces, at: number): IAutoMoviePlanarPoint[] => [
      points[walls[at]!.from]!,
      right.from,
      right.to,
      points[walls[at]!.to]!,
      left.to,
      left.from,
    ],
  );
  for (const [at, wall] of walls.entries()) {
    const from: IAutoMoviePlanarPoint = points[wall.from]!;
    const to: IAutoMoviePlanarPoint = points[wall.to]!;
    const length: number = Math.hypot(to.x - from.x, to.y - from.y);
    for (const side of ["left", "right"] as const) {
      const face: IBuildingWallFaces.IFace = faces[at]![side];
      const run: number =
        ((face.to.x - face.from.x) * (to.x - from.x) +
          (face.to.y - face.from.y) * (to.y - from.y)) /
        length;
      if (run <= ENVIRONMENT_TOUCH)
        refuse({
          kind: "parameter",
          axis: `${path}.rooms`,
          value: length,
          reason: `the wall ${wall.key} is ${length} m long, and the corners at its ends need ${length - run} m of its ${side} face`,
          fix: "lengthen the wall or thin its neighbours",
        });
    }
  }
  // Walls about one that is too short overlap because of it alone.
  if (refused) return null;

  for (const [at, wall] of walls.entries())
    for (let other: number = at + 1; other < walls.length; ++other) {
      const beside: IBuildingWall = walls[other]!;
      const apart: boolean = ![beside.from, beside.to].some(
        (end: number): boolean => end === wall.from || end === wall.to,
      );
      if (apart && polygonsOverlap(areas[at]!, areas[other]!))
        refuse({
          kind: "parameter",
          axis: `${path}.rooms`,
          value: [wall.key, beside.key],
          reason: `the walls ${wall.key} and ${beside.key} touch or overlap, and share no corner`,
          fix: "put both rooms on one centre line or move them apart",
        });
    }
  return refused ? null : faces;
}

/** Both face ends of a wall at one corner, seen from that corner. */
interface IEnds {
  left: IAutoMoviePlanarPoint;
  right: IAutoMoviePlanarPoint;
}

/** A wall that leaves a corner along the unit direction `(x, y)`. */
interface ILeg {
  wall: number;
  key: string;
  x: number;
  y: number;
  half: number;
  ends: IEnds;
}

/** Cross product below which two faces are in line, from the same source. */
const PARALLEL: number = 1e-9;

/** `MITER_LIMIT` of the same source, in half thicknesses. */
const MITRE_LIMIT: number = 10;
