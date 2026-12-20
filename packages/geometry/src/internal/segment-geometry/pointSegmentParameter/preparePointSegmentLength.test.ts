import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { preparePointSegmentLength } from "./preparePointSegmentLength";

const point = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

describe("preparePointSegmentLength", () => {
  test("measures to the clamped foot against a snapshot of the segment", () => {
    const start = point(-1, 0, 0);
    const end = point(1, 0, 0);
    const distance = preparePointSegmentLength(start, end);
    start.y = end.y = 2;
    assert.ok(Math.abs(distance(point(0, -1, 0)) - 1) <= 1e-12);
    // Past the end at (1, 0, 0): the 3-4-5 triangle.
    assert.ok(Math.abs(distance(point(4, 4, 0)) - 5) <= 1e-12);
  });

  test("measures from a point segment and keeps sub-nanometre spans", () => {
    const origin = point(0, 0, 0);
    assert.ok(Math.abs(preparePointSegmentLength(origin, origin)(point(0, 3, 4)) - 5) <= 1e-12);
    assert.ok(preparePointSegmentLength(origin, point(1e-10, 0, 0))(point(5e-11, 0, 0)) <= 1e-25);
  });
});
