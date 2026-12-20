import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { closestPointsBetweenSegments } from "./closestPointsBetweenSegments";

const point = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

describe("closestPointsBetweenSegments", () => {
  test("measures parallel, skew, crossing, collinear and point-segment gaps", () => {
    const axis = [point(-1, 0, 0), point(1, 0, 0)] as const;
    for (const [start, end, distance] of [
      [point(-1, 1, 0), point(1, 1, 0), 1],
      [point(0, 3, 1), point(0, 3, -1), 3],
      [point(0, -1, 0), point(0, 1, 0), 0],
      [point(3, 0, 0), point(4, 0, 0), 2],
      [point(0, 2, 0), point(0, 2, 0), 2],
    ] as const)
      assert.ok(Math.abs(closestPointsBetweenSegments(...axis, start, end).distance - distance) <= 1e-12, `gap ${distance}`);
  });

  test("returns the facing endpoints of collinear segments and one point where they touch", () => {
    const gap = closestPointsBetweenSegments(point(0, 0, 0), point(1, 0, 0), point(2, 0, 0), point(3, 0, 0));
    assert.deepEqual(gap.pointA, point(1, 0, 0));
    assert.deepEqual(gap.pointB, point(2, 0, 0));
    assert.ok(Math.abs(gap.distance - 1) <= 1e-12);
    const touching = closestPointsBetweenSegments(point(0, 0, 0), point(1, 0, 0), point(0, 0, 0), point(0, 0, 1));
    assert.equal(touching.distance, 0);
    assert.deepEqual(touching.pointA, touching.pointB);
  });

  test("finds the interior witnesses of micrometre segments crossing 1 micrometre apart", () => {
    const crossing = closestPointsBetweenSegments(
      point(-5e-6, 0, 0),
      point(5e-6, 0, 0),
      point(0, -5e-6, 1e-6),
      point(0, 5e-6, 1e-6),
    );
    assert.ok(Math.abs(crossing.distance - 1e-6) <= 1e-15);
    assert.ok(Math.hypot(crossing.pointA.x, crossing.pointA.y, crossing.pointA.z) <= 1e-15);
    assert.ok(Math.hypot(crossing.pointB.x, crossing.pointB.y, crossing.pointB.z - 1e-6) <= 1e-15);
  });
});
