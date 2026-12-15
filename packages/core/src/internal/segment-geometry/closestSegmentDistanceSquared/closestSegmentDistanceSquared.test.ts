import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { closestSegmentDistanceSquared } from "./closestSegmentDistanceSquared";

const point = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

describe("closestSegmentDistanceSquared", () => {
  test("squares parallel, skew, crossing, collinear and point-segment gaps", () => {
    const axis = [point(-1, 0, 0), point(1, 0, 0)] as const;
    for (const [start, end, distance] of [
      [point(-1, 1, 0), point(1, 1, 0), 1],
      [point(0, 3, 1), point(0, 3, -1), 3],
      [point(0, -1, 0), point(0, 1, 0), 0],
      [point(3, 0, 0), point(4, 0, 0), 2],
      [point(0, 2, 0), point(0, 2, 0), 2],
    ] as const)
      assert.ok(Math.abs(closestSegmentDistanceSquared(...axis, start, end) - distance ** 2) <= 1e-12, `gap ${distance}`);
  });

  test("returns exact dyadic squares and their binary64 saturation", () => {
    const origin = point(0, 0, 0);
    for (const exponent of [-550, -537, 250, 550]) {
      const sample = point(2 ** exponent, 0, 0);
      assert.equal(closestSegmentDistanceSquared(origin, origin, sample, sample), 2 ** (2 * exponent));
    }
  });
});
