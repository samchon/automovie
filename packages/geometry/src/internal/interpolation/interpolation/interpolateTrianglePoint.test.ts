import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { interpolateTrianglePoint } from "./interpolateTrianglePoint";

describe("interpolateTrianglePoint", () => {
  const triangle: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 4, y: 0, z: 0 },
    { x: 0, y: 4, z: 0 },
  ];

  test("seats a point by its barycentric weights", () => {
    assert.deepEqual(interpolateTrianglePoint(triangle, [0.25, 0.25, 0.5]), {
      x: 1,
      y: 2,
      z: 0,
    });
  });

  test("returns a fresh vector at a corner", () => {
    const corner: IAutoMovieVector3 = interpolateTrianglePoint(triangle, [0, 1, 0]);
    assert.deepEqual(corner, { x: 4, y: 0, z: 0 });
    assert.notEqual(corner, triangle[1]);
  });

  test("admits rounded decimal weights whose exact sum is one", () => {
    // The decimals are rounded, so only an outward enclosure of their sum
    // can contain one.
    const point: IAutoMovieVector3 = interpolateTrianglePoint(triangle, [0.1, 0.2, 0.7]);
    assert.ok(Math.abs(point.x - 0.8) <= 1e-15);
    assert.ok(Math.abs(point.y - 2.8) <= 1e-15);
  });

  test("rejects a wrong count or a negative weight", () => {
    assert.throws(
      () => interpolateTrianglePoint(triangle.slice(0, 2), [0.5, 0.5, 0]),
      /Triangle seating requires three points and nonnegative weights/,
    );
    assert.throws(
      () => interpolateTrianglePoint(triangle, [1.5, -0.5, 0]),
      /Triangle seating requires three points and nonnegative weights/,
    );
  });

  test("rejects weights whose sum cannot be one", () => {
    assert.throws(
      () => interpolateTrianglePoint(triangle, [0.5, 0.4, 0]),
      /Triangle seating weights need a represented unit-sum enclosure/,
    );
    for (const weights of [[0, 0, 0], [1, 1, 1], [-1, 1, 1]])
      assert.throws(() => interpolateTrianglePoint(triangle, weights), /seating/);
  });

  test("seats a corner of the largest finite triangle without overflow", () => {
    const max: IAutoMovieVector3 = { x: Number.MAX_VALUE, y: 0, z: 0 };
    assert.equal(interpolateTrianglePoint([max, max, max], [1, 0, 0]).x, Number.MAX_VALUE);
  });
});
