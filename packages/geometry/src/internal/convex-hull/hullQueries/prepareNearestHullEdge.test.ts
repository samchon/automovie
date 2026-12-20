import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHullEdge, IAutoMovieVector3 } from "@automovie/interface";

import { prepareNearestHullEdge } from "./prepareNearestHullEdge";

describe("prepareNearestHullEdge", () => {
  const p = (x: number, z: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z });
  const hull: IAutoMovieVector3[] = [p(0, 0), p(2, 0), p(2, 2), p(0, 2)];

  test("returns the nearest edge with the point's distance to it", () => {
    const nearest = prepareNearestHullEdge(hull);
    const found: IAutoMovieHullEdge = nearest(p(1, -3));
    assert.equal(found.start, hull[0]);
    assert.equal(found.end, hull[1]);
    assert.equal(found.distance, 3);
    // Past a corner the distance is to the corner, √(1 + 1).
    assert.equal(nearest(p(3, 3)).distance, Math.SQRT2);
  });

  test("keeps the first edge on a tie", () => {
    // (1, 1) is 1 from every edge of the square.
    const found: IAutoMovieHullEdge = prepareNearestHullEdge(hull)(p(1, 1));
    assert.equal(found.start, hull[0]);
  });

  test("reads one edge of a two-vertex hull and a zero-length edge of one vertex", () => {
    assert.equal(prepareNearestHullEdge([p(0, 0), p(4, 0)])(p(2, 1)).distance, 1);
    const single: IAutoMovieHullEdge = prepareNearestHullEdge([p(1, 1)])(p(4, 5));
    assert.equal(single.distance, 5);
    assert.equal(single.start, single.end);
  });

  test("throws when an empty hull is read", () => {
    const reader = prepareNearestHullEdge([]);
    assert.throws(() => reader(p(0, 0)), /nonempty hull/);
  });
});
