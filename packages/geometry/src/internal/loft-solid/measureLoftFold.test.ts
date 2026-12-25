import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftSolid } from "./ILoftSolid";
import { measureLoftFold } from "./measureLoftFold";
import { prepareLoftSolid } from "./prepareLoftSolid";

const LIMIT: number = 12;
/** Radius of the round of the gutter below. */
const GUTTER: number = 3;

/** A bar along y with a half round gutter in its front, which looks towards z. */
function bar(): ILoftSolid {
  const round: [number, number][] = Array.from({ length: 13 }, (_, i): [number, number] => {
    const turn: number = Math.PI * i / 12;
    return [GUTTER * Math.cos(turn), -GUTTER * Math.sin(turn)];
  });
  const outline: [number, number][] = [...round, [-6, 0], [-9, 0], [-12, 0], [-12, -6], [-12, -12], [0, -12], [12, -12], [12, -6], [12, 0], [9, 0], [6, 0]];
  const ring = (y: number): AutoMovieVector3Tuple[] => outline.map(([x, z]) => [x, y, z]);
  return prepareLoftSolid({
    detail: 0.75, rows: Array.from({ length: 9 }, (_, i) => ring(5 * i)), start: [0, 0, -7], end: [0, 40, -7],
  });
}

/** Radii at the vertices of the middle of the bar that a place holds. */
function radii(solid: ILoftSolid, holds: (x: number, z: number) => boolean): number[] {
  const { positions } = solid;
  return Array.from({ length: positions.length / 3 }, (_, v) => v)
    .filter((v) => Math.abs(positions[3 * v + 1]! - 20) < 6 && holds(positions[3 * v]!, positions[3 * v + 2]!))
    .map((v) => measureLoftFold(solid, v, LIMIT));
}

test("the ball at the bottom of a gutter has the radius of the gutter", () => {
  const read: number[] = radii(bar(), (x, z) => Math.abs(x) < 1 && z > -5);
  assert.ok(read.length > 0);
  for (const radius of read) assert.ok(Math.abs(radius - GUTTER) < 0.15 * GUTTER, `${radius}`);
});

test("a skin that is flat or raised leaves the ball as large as the limit", () => {
  const read: number[] = radii(bar(), (_, z) => z < -11);
  assert.ok(read.length > 0);
  for (const radius of read) assert.equal(radius, LIMIT);
});
