import type { AutoMovieVector2Tuple, IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { placeInRing } from "./placeInRing";
import { placeRingInRing } from "./placeRingInRing";

const p = (x: number, y: number): IAutoMovieVector2 => ({ x, y });
const SQUARE: readonly AutoMovieVector2Tuple[] = [[0, 0], [2, 0], [2, 2], [0, 2]];
/** The square without its upper right quarter. */
const L: readonly IAutoMovieVector2[] = [p(0, 0), p(2, 0), p(2, 1), p(1, 1), p(1, 2), p(0, 2)];

describe("placeInRing", (): void => {
  test("tells inside, outside and the ring itself in either winding", (): void => {
    for (const ring of [SQUARE, [...SQUARE].reverse()]) {
      assert.equal(placeInRing(p(1, 1), ring), 1);
      for (const at of [p(3, 1), p(-1, 1), p(1, 3), p(1, -1), p(3, 0), p(-1, 2)]) assert.equal(placeInRing(at, ring), -1);
      for (const at of [p(0, 0), p(2, 2), p(1, 0), p(2, 1), p(1, 2), p(0, 1)]) assert.equal(placeInRing(at, ring), 0);
    }
    assert.equal(placeInRing([0, 0], []), -1);
  });

  test("keeps out of the notch of a concave ring", (): void => {
    assert.equal(placeInRing(p(1.5, 1.5), L), -1);
    assert.equal(placeInRing(p(0.5, 1.5), L), 1);
    assert.equal(placeInRing(p(1.5, 0.5), L), 1);
    assert.equal(placeInRing(p(0.5, 1), L), 1);
  });

  test("counts a corner on the ray once", (): void => {
    const diamond: readonly AutoMovieVector2Tuple[] = [[1, 0], [2, 1], [1, 2], [0, 1]];
    assert.equal(placeInRing([0.5, 1], diamond), 1);
    assert.equal(placeInRing([-1, 1], diamond), -1);
  });

  test("is exact where the coordinates are, and takes the ring as wide as they may be off", (): void => {
    const beside: number = 2 + 2 ** -51;
    assert.equal(placeInRing([beside, 1], SQUARE), -1);
    assert.equal(placeInRing([beside, 1], SQUARE, 2 ** -51), 0);
    // The lower edge passes the origin, so it lies a subnormal distance from both places.
    const far: number = Number.MAX_VALUE;
    const skew: readonly AutoMovieVector2Tuple[] = [[-far, -2], [far, 2], [far, 4], [-far, 4]];
    for (const ring of [skew, [...skew].reverse()]) {
      assert.equal(placeInRing([-1, 0], ring), 1);
      assert.equal(placeInRing([1, 0], ring), -1);
    }
  });

  test("places a ring by the first corner that is not on the other", (): void => {
    assert.equal(placeRingInRing([p(0, 0), p(1, 0.5), p(0.5, 1)], SQUARE), 1);
    assert.equal(placeRingInRing([p(2, 2), p(3, 2), p(3, 3)], SQUARE), -1);
    assert.equal(placeRingInRing(SQUARE, SQUARE), 0);
  });
});
