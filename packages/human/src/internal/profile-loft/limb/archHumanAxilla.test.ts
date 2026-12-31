import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import { archHumanAxilla } from "./archHumanAxilla";

type Point = AutoMovieVector3Tuple;

const turns = [0, 45, 90, 180, 270, 315];
const head: Point = [0, 0, 0];
const normal: Point = [0.6, -0.8, 0];
const tape: Point = [36, -48, 0];
const places = Array.from({ length: 35 }, (_, i) => 1 + i / 100);
const frame = (place: number): IHumanRigFrame => ({
  origin: [120 * (place - 1), -160 * (place - 1), 0],
  along: normal, side: [-0.8, -0.6, 0], front: [0, 0, 1],
});

// A 200 mm humerus leans out along a 3:4 triangle. Each 2 mm of travel
// lowers the centre 1.6 mm. A taper of 8/3 mm cancels that drop exactly
// at the inner edge, leaving a flat ceiling at y = -60 mm.
const flat = (): Point[][] => places.map((_, i) => turns.map((turn): Point => {
  const angle = turn * Math.PI / 180;
  const inward = (100 - 8 * i / 3) * Math.cos(angle);
  return [1.2 * i - 0.8 * inward, -1.6 * i - 0.6 * inward, 40 * Math.sin(angle)];
}));

test("the inner arm arches once between distinct folds without tilting sections or moving the tape", () => {
  const rows = flat();
  const before = flat();
  archHumanAxilla({ frame }, rows, places, turns, head, { point: tape, normal }, 6);
  for (const [i, row] of rows.entries()) for (const [k, point] of row.entries()) {
    const original = before[i]![k]!;
    // The tape crosses at 60 mm, with the last 6 mm protected.
    if (i === 0 || i >= 27 || (k >= 2 && k <= 4)) assert.deepEqual(point, original);
    assert.equal(point[2], original[2]);
    assert.ok(Math.abs(3 * (point[0] - original[0]) - 4 * (point[1] - original[1])) < 1e-10);
  }
  const crest = (k: number) => {
    const lift = rows.map((row, i) => row[k]![1] - before[i]![k]![1]);
    const height = Math.max(...lift);
    const peak = lift.indexOf(height);
    assert.ok(height > 0);
    for (let i = 1; i <= 27; ++i) {
      const rise = lift[i]! - lift[i - 1]!;
      assert.ok(i <= peak ? rise > 0 : rise < 0);
    }
    return { height, peak };
  };
  const inner = crest(0);
  const front = crest(1);
  const back = crest(5);
  assert.ok(front.height < inner.height && back.height < inner.height);
  assert.ok(front.peak < inner.peak && inner.peak < back.peak);
});

test("a high crest hidden inside the chest rolls up from the wall to the protected arm", () => {
  const rows = flat();
  // A 6 mm rise inside the chest returns to the flat underside 36 mm
  // along the bone. The wall exposes only the shelf beyond that point.
  for (let i = 1; i < 18; ++i) {
    const [x, y, z] = rows[i]![0]!;
    const rise = Math.min(1, i / 8, (18 - i) / 4);
    rows[i]![0] = [x + 8 * rise, y + 6 * rise, z];
  }
  const before = flat();
  archHumanAxilla({ frame }, rows, places, turns, head, { point: tape, normal }, 6);
  const wall = rows[18]![0]!;
  const edge = rows[27]![0]!;
  assert.ok(edge[1] - wall[1] > 3);
  for (let i = 19; i <= 27; ++i) {
    const last = rows[i - 1]![0]!;
    const point = rows[i]![0]!;
    assert.ok(point[0] > last[0] && point[1] > last[1]);
  }
  assert.deepEqual(rows.slice(27), before.slice(27));
  for (const [i, row] of rows.entries()) assert.deepEqual(row.slice(2, 5), before[i]!.slice(2, 5));
});

test("the wall return preserves the buried lift and changes depth by at most half the axial travel", () => {
  const level = flat();
  const rows = flat();
  // Raise only the middle of the span. The first 10 mm beneath the
  // chest and the skin beside the tape agree on the two arms.
  for (let i = 6; i < 18; ++i) {
    const [x, y, z] = rows[i]![0]!;
    const rise = Math.min(1, (i - 5) / 6, (18 - i) / 4);
    rows[i]![0] = [x + 8 * rise, y + 6 * rise, z];
  }
  const before = rows.map((row) => row.slice());
  for (const arm of [level, rows]) archHumanAxilla({ frame }, arm, places, turns, head, { point: tape, normal }, 6);
  assert.ok(level[5]![0]![1] > before[5]![0]![1]);
  assert.deepEqual(rows.slice(0, 6), level.slice(0, 6));
  assert.ok(rows[18]![0]![1] < before[18]![0]![1]);
  assert.deepEqual(rows.slice(27), before.slice(27));
  for (const k of [0, 1, 5]) {
    let last = 0;
    for (let i = 1; i <= 27; ++i) {
      const point = rows[i]![k]!;
      const original = before[i]![k]!;
      const shift = 0.8 * (point[0] - original[0]) + 0.6 * (point[1] - original[1]);
      assert.ok(Math.abs(shift - last) <= 1, `row ${i}, column ${k}: ${last} to ${shift}`);
      last = shift;
    }
  }
});

test("the axillary arc keeps both diagonals of an oblique tape and the free interval", () => {
  const before = flat();
  // Put a crossing beside the wrap while the adjacent bearing still
  // has room to move. The oblique tape sees 28% of a sideways move.
  before[23]![5] = before[34]![5]!;
  const rows = before.map((row) => row.slice());
  const clearance = ([x, y]: Point) => 60 - 0.8 * x + 0.6 * y;
  archHumanAxilla({ frame }, rows, places, turns, head, { point: [48, -36, 0], normal: [0.8, -0.6, 0] }, 6);
  let crossings = 0;
  let shifted = false;
  for (let i = 1; i < rows.length; ++i) for (let k = 0; k < turns.length; ++k) {
    const point = rows[i]![k]!;
    const original = before[i]![k]!;
    assert.equal(point[2], original[2]);
    assert.ok(Math.abs(3 * (point[0] - original[0]) - 4 * (point[1] - original[1])) < 1e-10);
    if (clearance(original) <= 6) assert.deepEqual(point, original);
    else {
      assert.ok(clearance(point) > 6);
      if (Math.abs(clearance(point) - clearance(original)) > 0.1) shifted = true;
    }
    const next = (k + 1) % turns.length;
    const corners = [[i - 1, k], [i - 1, next], [i, k], [i, next]] as const;
    const heights = corners.map(([j, c]) => clearance(before[j]![c]!));
    if (Math.min(...heights) > 0 || Math.max(...heights) < 0) continue;
    if (!next && Math.max(...heights) > 6) ++crossings;
    for (const [j, c] of corners) assert.deepEqual(rows[j]![c], before[j]![c]);
  }
  assert.ok(crossings > 0 && shifted);
});

test("a diagonal tape crossing protects both neighbouring sections across the angular wrap", () => {
  const rows = flat();
  const before = flat();
  // Carry one corner past the tape, leaving its neighbours well above it.
  rows[20]![5] = before[31]![5]!;
  archHumanAxilla({ frame }, rows, places, turns, head, { point: tape, normal }, 6);
  for (const i of [19, 20, 21]) assert.deepEqual(rows[i]![0], before[i]![0]);
  assert.ok(rows[19]![1]![1] > before[19]![1]![1]);
});
