import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bendHumanThigh } from "./bendHumanThigh";
import { locateHumanThighBend } from "./locateHumanThighBend";
import { runHumanFold } from "./runHumanFold";

test.each([8, 16])("the %d front columns need no posterior band or depth", (count): void => {
  let widths = 0;
  const fold = { seat: {
    get outside() {
      ++widths;
      return 165;
    },
    front: 90, back: -130, flat: 1,
  } };
  let depths = 0;
  for (let i = 0; i < count; ++i) {
    const { held, rise } = runHumanFold(fold, [70 + i, 60], 0);
    assert.equal(held, 0);
    assert.equal(rise, 0);
    const slope: AutoMovieVector3Tuple = [2, -50, 0];
    const { bend } = bendHumanThigh([70 + i, 850, 60], [72 + i, 800, 60], slope, slope, held);
    const change: AutoMovieVector3Tuple = [2, -50, 0];
    Object.defineProperty(change, 1, { get() {
      ++depths;
      return -50;
    } });
    assert.equal(locateHumanThighBend(change, slope, slope, held), bend);
    assert.equal(bend, 0.5);
  }
  assert.deepEqual([depths, widths], [0, 0]);
});

test.each([1, -1])("the thigh turns evenly with unequal end tangents in direction %d", (side): void => {
  // 20 mm per squared interval for six tenths, then -20 for four,
  // gives 3.6 mm by the join and a further 3.2 mm by the fold.
  const from: AutoMovieVector3Tuple = [30, 800, 0];
  const to: AutoMovieVector3Tuple = [30, 750, side * 6.8];
  const leave: AutoMovieVector3Tuple = [0, -50, 0];
  const reach: AutoMovieVector3Tuple = [0, -50, side * 4];
  const { bend, upper, lower } = bendHumanThigh(from, to, leave, reach, 0);
  assert.ok(Math.abs(bend - 0.6) < 1e-12);
  const joint: AutoMovieVector3Tuple = [30, 770, side * 3.6];
  const tangent: AutoMovieVector3Tuple = [0, -50, side * 12];
  for (const [start, slope, square, t] of [[from, leave, upper, bend], [to, reach, lower, bend - 1]] as const) {
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.combine([[1, start], [t, slope], [t * t, square]]), joint)) < 1e-10);
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.add(slope, AutoMovieGeometrySolidVector.scale(square, 2 * t)), tangent)) < 1e-10);
  }
  const backwards = bendHumanThigh(to, from, AutoMovieGeometrySolidVector.scale(reach, -1), AutoMovieGeometrySolidVector.scale(leave, -1), 0);
  assert.ok(Math.abs(backwards.bend - 0.4) < 1e-12);
});

test("a straight thigh and a held fold keep their own ways down", (): void => {
  const from: AutoMovieVector3Tuple = [30, 800, 10];
  const to: AutoMovieVector3Tuple = [32, 750, 10];
  const slope: AutoMovieVector3Tuple = [2, -50, 0];
  const free = bendHumanThigh(from, to, slope, slope, 0);
  assert.equal(free.bend, 0.5);
  assert.equal(AutoMovieGeometrySolidVector.norm(free.upper) + AutoMovieGeometrySolidVector.norm(free.lower), 0);
  assert.equal(bendHumanThigh(from, to, slope, slope, 1).bend, 0.65);
});
