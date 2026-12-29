import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureHullDistance2D } from "./measureHullDistance2D";

describe("measureHullDistance2D", () => {
  const p = (x: number, z: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z });
  const box = (x: number, z: number, w: number, d: number): IAutoMovieVector3[] => [
    p(x - w / 2, z - d / 2),
    p(x + w / 2, z - d / 2),
    p(x + w / 2, z + d / 2),
    p(x - w / 2, z + d / 2),
  ];
  const both = (a: IAutoMovieVector3[], b: IAutoMovieVector3[]): number => {
    const distance: number = measureHullDistance2D(a, b);
    assert.equal(measureHullDistance2D(b, a), distance);
    return distance;
  };

  test("is the gap between the nearest sides or corners", () => {
    assert.equal(both(box(0, 0, 2, 2), box(5, 0, 2, 4)), 3);
    // Corner (1, 1) to corner (4, 5): the 3-4-5 triangle.
    assert.equal(both(box(0, 0, 2, 2), box(5, 6, 2, 2)), 5);
  });

  test("is zero where hulls meet, also when neither holds a corner of the other", () => {
    assert.equal(both(box(0, 0, 2, 2), box(0.1, 0, 0.2, 0.2)), 0);
    assert.equal(both(box(0, 0, 10, 1), box(0, 0, 1, 10)), 0);
    assert.equal(both(box(0, 0, 2, 2), box(2, 0, 2, 2)), 0);
  });

  test("takes a point and a segment as hulls and does not read heights", () => {
    assert.equal(both([p(0, 0, 9)], [p(3, 4, -2)]), 5);
    assert.equal(both([p(-1, 2), p(1, 2)], box(0, 0, 2, 2)), 1);
    assert.equal(both([p(0, 0)], box(0, 0, 2, 2)), 0);
    assert.equal(both([], box(0, 0, 2, 2)), Infinity);
  });

  test("stops immediately on zero separation between crossing convex polygons (#8178)", () => {
    // Two crossing thin strips (neither contains a vertex of the other) with 16 edges each:
    // edge 0 of stripA crosses edge 0 of stripB immediately -> returns 0 without scanning all 256 pairs.
    const stripA: IAutoMovieVector3[] = [
      p(-5, -0.1),
      p(5, -0.1),
      ...Array.from({ length: 7 }, (_, i) => p(5 - i * 0.01, -0.1 + (i + 1) * 0.025)),
      p(5, 0.1),
      p(-5, 0.1),
      ...Array.from({ length: 5 }, (_, i) => p(-5 - (i + 1) * 0.001, 0.1 - (i + 1) * 0.03)),
    ];
    const stripB: IAutoMovieVector3[] = [
      p(-0.1, -5),
      p(0.1, -5),
      p(0.1, 5),
      p(-0.1, 5),
    ];
    assert.equal(measureHullDistance2D(stripA, stripB), 0);
    assert.equal(measureHullDistance2D(stripB, stripA), 0);
  });
});
