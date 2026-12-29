import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanTestShoulder } from "../../test/skin-rig/createHumanTestShoulder";
import { prepareHumanShoulderCut } from "./prepareHumanShoulderCut";
import { readHumanShoulderWall } from "./readHumanShoulderWall";
import { tautHumanShoulder } from "./tautHumanShoulder";

type Point = AutoMovieVector3Tuple;

const { trunk, rows, joints, body, half } = createHumanTestShoulder();
const wall = readHumanShoulderWall(trunk)!;
const skin = tautHumanShoulder(wall, rows, joints, body, half)!;

test.each([64, 128])("a shoulder cut reads its %i columns once and searches each crossing", (n) => {
  const points = Array.from({ length: n + 1 }, (_, i): Point => [i, 0, 7 + 2 * i]);
  let reads = 0;
  const at = prepareHumanShoulderCut(new Proxy(points, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key);
    },
  }), 7, 2);
  assert.ok(reads <= n + 2);
  for (const sign of [1, -1] as const) for (let i = 0; i < n; ++i) {
    const before = reads;
    assert.equal(at(i + 0.25, sign), sign * (2 * i + 0.5));
    // Two endpoints, a binary search, one span and at most two fresh tangents.
    assert.ok(reads - before <= Math.log2(n) + 10, String(reads - before));
  }
});

test("a folded shoulder keeps the outermost crossing, vertical ties and the two end slopes", () => {
  // Three traversals. The return lies behind, the last spans a vertical fold.
  const points: Point[] = [
    [0, 0, 10], [8, 0, 18], [8, 0, -8], [0, 0, 0],
    [0, 0, 20], [4, 0, 24], [4, 0, 50], [4, 0, -40], [4, 0, 24], [8, 0, 28],
  ];
  for (const cut of [points, [...points].reverse()]) {
    const at = prepareHumanShoulderCut(cut, 3, 2);
    for (const x of [0, 0.01, 2, 3.999, 4.001, 7, 8]) {
      assert.ok(Math.abs(at(x, 1) - (17 + x)) < 1e-12);
      assert.ok(Math.abs(at(x, -1) - (3 + x)) < 1e-12);
    }
    assert.deepEqual([at(4, 1), at(4, -1)], [47, 43]);
    assert.deepEqual([at(-1, 1), at(9, -1)], [17, 9]);
  }
  const curve = prepareHumanShoulderCut([[0, 0, 0], [1, 0, 1], [2, 0, 4]], 0, 2);
  // The middle slope of the cubic is the harmonic mean of 1 and 3.
  assert.equal(curve(0.5, 1), 0.4375);
  assert.equal(curve(1.5, -1), -2.3125);
  assert.equal(prepareHumanShoulderCut([], 0, 2)(1, 1), 0);
});

// The bare trunk has fallen from 45 to 30 mm there, and the arm has not yet risen.
test("no level cut goes in between the trunk and the deltoid", () => {
  for (const sign of [1, -1] as const) for (const y of [90, 110, 130]) for (const x of [10, 50, 75, 90, 120])
    assert.ok(Math.abs(skin.taut([x, y, 0], sign) - 45) < 0.1, `${skin.taut([x, y, 0], sign)} at ${x}, ${y}`);
});

test("a breast lies on the taut skin and takes no part in it", () => {
  const breasts = wall.columns.map((column) => column.map((one) => ({ ...one, skin: [one.skin[0], one.skin[1], one.skin[2] + 60] as Point })));
  const other = tautHumanShoulder({ ...wall, columns: breasts }, rows, joints, body, half)!;
  for (const x of [20, 60, 100]) assert.equal(other.taut([x, 110, 0], 1), skin.taut([x, 110, 0], 1));
});

test("the trunk comes out to the taut skin before the seam and dives under the arm past it", () => {
  // 45 degrees out of the trunk the skin lies 13.2 mm farther forward.
  assert.ok(Math.abs(skin.way([70.7, 110, 31.8], [Math.SQRT1_2, 0, Math.SQRT1_2]) - 13.2 * Math.SQRT2) < 0.2);
  // Straight aside it meets its own back where it has sunk by the depth of the arm there.
  const out: number = 100 + skin.way([100, 110, 0], [1, 0, 0]);
  assert.ok(Math.abs(skin.dive(skin.seam([out, 110, 0])) - skin.taut([out, 110, 0], 1)) < 1, `${out}`);
  assert.equal(skin.way([50, 110, 60], [0, 0, 1]), 0);
});

test("the taut skin ends at the ridge, at the tape in the armpit and at the tape over the bust", () => {
  assert.equal(skin.weight([90, 120, 45]), 1);
  for (const y of [150, 60, 40]) assert.equal(skin.weight([120, y, 45]), 0, `${y}`);
});

test("a person whose heights do not tell the armpit has no taut skin", () => {
  assert.equal(tautHumanShoulder(wall, rows, joints, { acromialHeight: 150 }, half), undefined);
  assert.equal(tautHumanShoulder(wall, rows, joints, { axillaHeight: 150, acromialHeight: 60 }, half), undefined);
  assert.equal(tautHumanShoulder(wall, rows, joints, body, undefined), undefined);
});
