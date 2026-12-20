import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { preparePointSegmentSquaredLength } from "./preparePointSegmentSquaredLength";

const point = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

describe("preparePointSegmentSquaredLength", () => {
  test("squares the clamped foot distance against a snapshot of the segment", () => {
    const start = point(-1, 0, 0);
    const end = point(1, 0, 0);
    const squared = preparePointSegmentSquaredLength(start, end);
    start.y = end.y = 2;
    assert.ok(Math.abs(squared(point(0, -1, 0)) - 1) <= 1e-12);
    assert.ok(Math.abs(squared(point(4, 4, 0)) - 25) <= 1e-12);
  });

  test("returns exact dyadic squares and their binary64 saturation", () => {
    const origin = point(0, 0, 0);
    const squared = preparePointSegmentSquaredLength(origin, origin);
    for (const exponent of [-550, -537, 250, 550]) assert.equal(squared(point(2 ** exponent, 0, 0)), 2 ** (2 * exponent));
  });
});
