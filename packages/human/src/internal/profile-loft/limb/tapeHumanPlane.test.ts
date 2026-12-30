import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { tapeHumanPlane } from "./tapeHumanPlane";

test("the active tape derivative includes rotation and translation of the cut through a tapered tube", () => {
  const cut = tapeHumanPlane.over({
    at: (y, turn) => {
      const angle = turn * Math.PI / 180;
      const radius = 47 + 0.13 * y + 0.0004 * y * y;
      return [radius * Math.cos(angle), y, 0.8 * radius * Math.sin(angle)];
    },
  }, -50, 50, 2);
  const angle = 0.31;
  const motion: tapeHumanPlane.IMotion = {
    normal: [0, -Math.sin(angle), Math.cos(angle)], point: [0, 3, 1],
  };
  const read = (t: number, response?: tapeHumanPlane.IMotion) => cut({
    normal: [0, Math.cos(angle + t), Math.sin(angle + t)], point: [0, 0.4 + 3 * t, 1 + t],
  }, undefined, response)!;
  assert.equal(read(0, motion), read(0));
  const h = 1e-6;
  const rate = (read(h) - read(-h)) / (2 * h);
  assert.ok(Math.abs(rate) > 1 && Math.abs(rate - motion.slope!) < 1e-5);
  assert.equal(cut({ point: [0, 200, 0], normal: [0, 1, 0] }, undefined, motion), null);
  assert.equal(motion.slope, undefined);
});

test.each([24, 48])("share the full tilted neck between cuts at %i intervals", (count) => {
  // The plane through the front reaches the nape 100 mm higher.
  // From the off-centre bone the local search stops before it.
  const section = (height: number, turn: number): AutoMovieVector3Tuple => {
    const angle = turn * Math.PI / 180;
    return [50 * AutoMovieGeometryMath.cos(angle), height, 50 * AutoMovieGeometryMath.sin(angle)];
  };
  const seen = new Set<string>();
  const cut = tapeHumanPlane.over({
    at(height, turn) {
      assert.ok(height >= 0 && height <= 120);
      const key = [height, turn].join();
      assert.ok(!seen.has(key), key);
      seen.add(key);
      return section(height, turn);
    },
  }, 0, 120, 120 / count);
  assert.equal(seen.size, 0);
  const point: AutoMovieVector3Tuple = [0, 60, 0];
  const tilted: AutoMovieVector3Tuple = [0, Math.SQRT1_2, Math.SQRT1_2];
  assert.equal(tapeHumanPlane({ at: section }, { point, normal: tilted }, 20, 120 / count), null);
  const tape = cut({ point, normal: tilted });
  // Ramanujan's ellipse perimeter differs by less than 0.001 mm
  // at this aspect ratio. The remaining error is that of the chords.
  const a = 50 * Math.SQRT2;
  const b = 50;
  const expected = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  assert.ok(tape !== null && Math.abs(tape - expected) < 0.05);
  const reads = seen.size;
  assert.ok(reads > 0 && reads <= (count + 1) * 36);
  const upright = cut({ point, normal: [0, 1, 0] });
  assert.ok(upright !== null && Math.abs(upright - 100 * Math.PI) < 0.05);
  assert.equal(cut({ point, normal: tilted }), tape);
  assert.equal(seen.size, reads);
  const gaps: number[] = [];
  assert.equal(cut({ point: [0, 121, 0], normal: [0, 1, 0] }, (turn) => gaps.push(turn)), null);
  assert.deepEqual(gaps, [0]);
  assert.ok(seen.size <= (count + 1) * 36);
});

test.each([1, -1])("a cut stays within twelve rows in direction %s and reports the first gap", (sign): void => {
  for (const level of [20, 12, 0, 11.5]) {
    const reads = new Set<string>();
    const missed: number[] = [];
    const at = (place: number, turn: number): AutoMovieVector3Tuple => {
      assert.ok(Math.abs(place) <= 12);
      const key: string = place + "/" + turn;
      assert.ok(!reads.has(key));
      reads.add(key);
      const angle: number = turn * Math.PI / 180;
      return [50 * AutoMovieGeometryMath.cos(angle), place, 50 * AutoMovieGeometryMath.sin(angle)];
    };
    const tape = tapeHumanPlane({ at }, { point: [0, level * sign, 0], normal: [0, 1, 0] }, 0, 1, (turn) => missed.push(turn));
    assert.equal(reads.size, 36 * (level === 0 ? 1 : 13));
    if (level === 20) {
      assert.equal(tape, null);
      assert.deepEqual(missed, [0]);
    } else {
      assert.ok(tape !== null && Math.abs(tape - 100 * Math.PI) < 0.05);
      assert.deepEqual(missed, []);
    }
  }
});


test("a crossing reads only its own bracket and nearest parabola", () => {
  const plane: Parameters<typeof tapeHumanPlane>[1] = { point: [0, 0, 0], normal: [0, 1, 0] };
  const offsets = new Map([
    [0, 6], [10, -6], [20, 0.25], [30, -0.75], [40, 1.5], [50, -11.75],
  ]);
  const seen = new Set<string>();
  const at = (place: number, turn: number): AutoMovieVector3Tuple => {
    const key = [place, turn].join();
    assert.ok(!seen.has(key), key);
    seen.add(key);
    const angle = turn * Math.PI / 180;
    return [50 * AutoMovieGeometryMath.cos(angle), place - (offsets.get(turn) ?? 0), 50 * AutoMovieGeometryMath.sin(angle)];
  };
  const tape = tapeHumanPlane({ at }, plane, 0, 1);
  assert.ok(tape !== null && Math.abs(tape - 100 * Math.PI) < 0.05);
  // The ray at 20 degrees needs the opposite row, the one at 30
  // the next row, and the tie at 40 keeps the nearer row to the origin.
  assert.equal(seen.size, 36 + 6 + 6 + 2 + 2 + 2 + 12);
  assert.ok(seen.has("-1,20") && seen.has("-2,30") && !seen.has("3,40"));
  seen.clear();
  const cut = tapeHumanPlane.over({ at }, -12, 12, 1);
  assert.equal(cut(plane), tape);
  const reads = seen.size;
  assert.equal(cut(plane), tape);
  assert.equal(seen.size, reads);

  // The earliest missing ray can belong to the second walk.
  seen.clear();
  offsets.set(10, 13);
  offsets.set(220, -13);
  const gaps: number[] = [];
  assert.equal(tapeHumanPlane({ at }, plane, 0, 1, (turn) => gaps.push(turn)), null);
  assert.deepEqual(gaps, [10]);
});
