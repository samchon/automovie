import type { IAutoMovieVector3 } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { orientSolidChart } from "../solid-chart-mesh/orientSolidChart";
import { dot, scale, subtract } from "../vectors/vector3";
import type { IWallEnd } from "./IWallEnd";
import type { IWallRun } from "./IWallRun";
import { faceRectangle } from "./faceRectangle";
import { wallReach } from "./wallReach";

/**
 * End the walls of a storey where they meet.
 *
 * Two walls end in the plane through the two lines in which their inner faces and their
 * outer faces meet. With the unit normals `N` toward one side of the way round the corner
 * and the thicknesses `t`, it runs through the corner and has the normal `N₁·t₂ − N₂·t₁`,
 * for any angle, lean and thickness. Of more than two, the two that go on the straightest
 * do so, and the others end within them.
 *
 * Walls in one line have no such plane and end square, as do those that such planes would
 * cut through.
 */
export function wallEnds(
  walls: readonly IWallRun[],
  report: (wall: IWallRun, reason: string) => void,
): void {
  const corners: Map<string, ICorner[]> = new Map();
  for (const wall of walls) {
    wall.ends = [SQUARE, SQUARE];
    if (!wall.thickness) continue;
    for (const end of [0, 1] as const) {
      const { x, z } = end ? wall.b : wall.a;
      const key: string = `${x},${z}`;
      corners.set(key, [...(corners.get(key) ?? []), { wall, end }]);
    }
  }
  const pairs: (readonly [ICorner, ICorner])[] = [];
  for (const row of corners.values()) {
    const pair = straightest(row);
    if (pair && meet(...pair)) pairs.push(pair);
  }
  const crossed: ReadonlySet<IWallRun> = new Set(walls.filter(crosses));
  for (const pair of pairs)
    if (pair.some(({ wall }) => crossed.has(wall)))
      for (const corner of pair) cut(corner, SQUARE);
  for (const wall of crossed)
    report(wall, "A wall is too short for the corners at its ends, which stay square");

  function meet(one: ICorner, other: ICorner): boolean {
    const [a, b] = [one, other].map(axes) as [IAxes, IAxes];
    // Along the way round the corner, one wall comes and the other one goes.
    const turned: number = (one.end ? 1 : -1) * (other.end ? -1 : 1);
    if (straight(one, other)) {
      if (one.wall.lean !== turned * other.wall.lean)
        report(one.wall, "Two walls in one line that lean apart end square");
      return false;
    }
    const plane: IAutoMovieVector3 = subtract(
      scale(a.normal, other.wall.thickness),
      scale(b.normal, turned * one.wall.thickness),
    );
    for (
      const [corner, { along, up, normal }] of
      [
        [one, a],
        [other, b],
      ] as const
    ) {
      const slant: number = -dot(plane, along);
      cut(corner, { y: dot(plane, up) / slant, z: dot(plane, normal) / slant });
    }
    return true;
  }
}

const SQUARE: IWallEnd = { y: 0, z: 0 };

/** One end of a wall: 0 at its `a`, 1 at its `b`. */
interface ICorner {
  readonly wall: IWallRun;
  readonly end: 0 | 1;
}

/** The axes of a wall's own frame. */
interface IAxes {
  readonly along: IAutoMovieVector3;
  readonly up: IAutoMovieVector3;
  readonly normal: IAutoMovieVector3;
}

function cut({ wall, end }: ICorner, value: IWallEnd): void {
  wall.ends = end ? [wall.ends[0], value] : [value, wall.ends[1]];
}

function axes({ wall: { a, b, length, lean } }: ICorner): IAxes {
  const [x, z]: [number, number] = [(b.x - a.x) / length, (b.z - a.z) / length];
  const angle: number = lean * Math.PI / 180;
  const [sine, cosine]: [number, number] = [
    sinBinary64(angle),
    cosBinary64(angle),
  ];
  return {
    along: { x, y: 0, z },
    up: { x: -z * sine, y: cosine, z: x * sine },
    normal: { x: -z * cosine, y: -sine, z: x * cosine },
  };
}

function straight(one: ICorner, other: ICorner): boolean {
  const [p, q, r] = [
    one.end ? one.wall.b : one.wall.a,
    one.end ? one.wall.a : one.wall.b,
    other.end ? other.wall.a : other.wall.b,
  ];
  return !orientSolidChart([p.x, p.z], [q.x, q.z], [r.x, r.z]);
}

function straightest(
  row: readonly ICorner[],
): readonly [ICorner, ICorner] | null {
  let best: readonly [ICorner, ICorner] | null = null;
  let least: number = Infinity;
  for (const [i, one] of row.entries())
    for (const other of row.slice(i + 1)) {
      const angle: number = (one.end === other.end ? 1 : -1) *
        dot(axes(one).along, axes(other).along);
      if (angle < least) [best, least] = [[one, other], angle];
    }
  return best;
}

function crosses(wall: IWallRun): boolean {
  const { bottom, top } = faceRectangle(wall.outline);
  return [bottom, top].some((y) =>
    [-0.5, 0.5].some((side) => {
      const [first, last] = wallReach(wall, y, side * wall.thickness);
      return first >= last;
    }),
  );
}
