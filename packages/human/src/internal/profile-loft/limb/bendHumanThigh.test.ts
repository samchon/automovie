import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bendHumanThigh } from "./bendHumanThigh";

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
    assert.ok(V.norm(V.sub(V.combine([[1, start], [t, slope], [t * t, square]]), joint)) < 1e-10);
    assert.ok(V.norm(V.sub(V.add(slope, V.scale(square, 2 * t)), tangent)) < 1e-10);
  }
  const backwards = bendHumanThigh(to, from, V.scale(reach, -1), V.scale(leave, -1), 0);
  assert.ok(Math.abs(backwards.bend - 0.4) < 1e-12);
});

test("a straight thigh and a held fold keep their own ways down", (): void => {
  const from: AutoMovieVector3Tuple = [30, 800, 10];
  const to: AutoMovieVector3Tuple = [32, 750, 10];
  const slope: AutoMovieVector3Tuple = [2, -50, 0];
  const free = bendHumanThigh(from, to, slope, slope, 0);
  assert.equal(free.bend, 0.5);
  assert.equal(V.norm(free.upper) + V.norm(free.lower), 0);
  assert.equal(bendHumanThigh(from, to, slope, slope, 1).bend, 0.65);
});
