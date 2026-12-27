import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { HumanHipSizes } from "./HumanHipSizes";
import { readHumanHip } from "./readHumanHip";

test("the tape runs round both sides at its level", (): void => {
  const tube = (x: number, radius: number): AutoMovieVector3Tuple[][] => [0, 10, 20].map((y) =>
    Array.from({ length: 180 }, (_, i) => [x + radius * AutoMovieGeometryMath.cos(Math.PI * i / 90), y, radius * AutoMovieGeometryMath.sin(Math.PI * i / 90)]));
  // A band round two circles is one circumference and twice their distance.
  const [both, breadth, depth]: HumanHipSizes = readHumanHip(13, [tube(90, 80)]);
  assert.ok(Math.abs(breadth - 340) < 0.1 && Math.abs(depth - 160) < 0.1);
  assert.ok(Math.abs(both - (160 * Math.PI + 360)) < 0.1, `${both}`);
  // A trunk inside the band changes nothing.
  assert.ok(Math.abs(readHumanHip(13, [tube(90, 80), tube(0, 70)])[0] - both) < 1e-9);
});

test("the tape runs round offset thighs only once", (): void => {
  const thigh = (offset: number): AutoMovieVector3Tuple[][] => [0, 10].map((y) => [
    [50, y, offset - 10], [70, y, offset - 10], [70, y, offset + 10], [50, y, offset + 10],
  ]);
  const [tape, breadth, depth]: HumanHipSizes = readHumanHip(5, [thigh(0)], [thigh(50)]);
  // The two bridges run 120 mm across and 50 mm forward, so each is 130 mm.
  assert.equal(breadth, 140);
  assert.equal(depth, 70);
  assert.equal(tape, 2 * 130 + 4 * 20);
});
