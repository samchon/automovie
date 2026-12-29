import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanTestShoulder } from "../../test/skin-rig/createHumanTestShoulder";
import { readHumanShoulderWall } from "./readHumanShoulderWall";
import { seatHumanShoulder } from "./seatHumanShoulder";
import { tautHumanShoulder } from "./tautHumanShoulder";

type Point = AutoMovieVector3Tuple;

// A cylinder of radius 45 mm meets a flat support 20 mm beyond its
// front and back. The shoulder still supplies its own quadratic dive.
function shoulder(factor: number) {
  const { trunk, rows, joints, body, half } = createHumanTestShoulder(factor);
  const skin = tautHumanShoulder(readHumanShoulderWall(trunk)!, rows, joints, body, half)!;
  const seat = (seam: typeof skin.seam, wall: number, plane = skin.plane) =>
    seatHumanShoulder(rows, {
      ...skin, seam, plane, weight: () => 1, taut: () => 65, over: () => () => wall,
    }, [], joints, body, half);
  return { rows, seat };
}

test("the supported arm dives on the buried side of a slanting seam on either flank", () => {
  for (const factor of [1, 2]) for (const sign of [1, -1] as const) {
    const { seat } = shoulder(factor);
    const i = 8 * factor;
    const k = (sign > 0 ? 12 : 36) * factor;
    const opposite = (sign > 0 ? 36 : 12) * factor;
    // At x = 120 the unseated pole lies on the seam. Sliding out
    // 20 mm crosses 12 mm of the 3:4 slope on just one flank.
    const seam = ([x, , z]: Point) => 0.8 * (x - 120) - 0.6 * (sign * z - 45);
    const row = seat(seam, 65)[i]!;
    const depth = sign * row[k]![2];
    assert.ok(depth > 45 && depth < 63, String(depth));
    assert.equal(-sign * row[opposite]![2], 65);
    // Moving the seam to the supported pole must restore tangency.
    const at = (offset: number) => sign * seat((p) => seam(p) + 12 + offset, 65)[i]![k]![2];
    assert.equal(at(0.1), 65);
    assert.ok(Math.abs(at(-0.1) - 65) < 0.001);
  }
});

test("a buried arm leaves the wall without a corner and keeps already deep support", () => {
  const { seat } = shoulder(1);
  const at = (wall: number) => seat(() => -12, wall)[8]![12]![2];
  // The cylinder dives 12² / (2 × 15) = 4.8 mm. The two limiting
  // depths coincide at 69.8 mm. Compare the slopes on either side.
  const left = at(69.8) - at(69.79);
  const right = at(69.81) - at(69.8);
  assert.ok(Math.abs(right - left) < 0.0001, String([left, right]));
  assert.ok(at(65) < at(69.8) && at(69.8) < 65);
  assert.equal(at(90), 65);
});

test("both diagonals touching the oblique tape stay fixed under shoulder support", () => {
  const { rows, seat } = shoulder(1);
  const point: Point = [120, 95, 0];
  const normal: Point = [0.6, -0.8, 0];
  const drawn = seat(() => -12, 65, () => ({ point, normal }));
  let crossings = 0;
  for (let i = 1; i < rows.length; ++i) for (let k = 0; k < rows[i]!.length; ++k) {
    const l = (k + 1) % rows[i]!.length;
    const corners = [[i - 1, k], [i - 1, l], [i, k], [i, l]] as const;
    const heights = corners.map(([j, c]) => V.dot(V.sub(rows[j]![c]!, point), normal));
    if (Math.min(...heights) > 0 || Math.max(...heights) < 0) continue;
    ++crossings;
    for (const [j, c] of corners) assert.deepEqual(drawn[j]![c], rows[j]![c]);
  }
  assert.ok(crossings > 0);
  assert.ok(drawn[8]![12]![2] > rows[8]![12]![2]);
});
