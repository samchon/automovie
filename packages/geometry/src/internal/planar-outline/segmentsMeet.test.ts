import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { planarRounding } from "../planar-area/planarRounding";
import { segmentsMeet } from "./segmentsMeet";

const p = (x: number, y: number): IAutoMovieVector2 => ({ x, y });

describe("segmentsMeet", (): void => {
  test("tells a crossing from a touch and from segments apart, in any order", (): void => {
    const [origin, end, middle] = [p(0, 0), p(2, 0), p(1, 0)];
    for (const [a, b, c, d, expected] of [
      [origin, p(2, 2), p(0, 2), end, "cross"],
      // An end on the other segment, on its end, and a shared stretch.
      [origin, end, middle, p(1, 5), "touch"],
      [origin, end, end, p(3, 1), "touch"],
      [origin, end, middle, p(3, 0), "touch"],
      // A segment that stops 1e-6 above the line misses it.
      [origin, end, p(1, 1e-6), p(1, 1), null],
      [origin, end, p(3, 0), p(4, 0), null],
      [origin, end, p(0, 1), p(2, 1), null],
      [origin, p(1, 1), p(2, 0), p(3, -5), null],
      // A segment without length meets where it lies on the other.
      [origin, end, middle, middle, "touch"],
      [origin, end, p(3, 0), p(3, 0), null],
    ] as const)
      for (const rounding of [0, planarRounding([a, b, c, d], "x", "y")]) {
        assert.equal(segmentsMeet(a, b, c, d, rounding), expected);
        assert.equal(segmentsMeet(d, c, a, b, rounding), expected);
      }
  });

  test("tells an end one place of binary64 beside the line from one on it", (): void => {
    // Seen from (24, 24) both ends are as far away once the difference is rounded.
    const beside: number = 0.5 + 2 ** -53;
    assert.equal(24 - beside, 24 - 0.5);
    assert.equal(segmentsMeet([0.5, beside], [0, 5], [24, 24], [0.25, 0.25]), null);
    assert.equal(segmentsMeet([0.5, 0.5], [0, 5], [24, 24], [0.25, 0.25]), "touch");
    assert.equal(segmentsMeet([0.5, beside], [0, 5], [24, 24], [0.25, 0.25], 2 ** -53), "touch");
  });

  test("tells two that cross by less than the rounding", (): void => {
    const h: number = 2 ** -54;
    for (const rounding of [0, planarRounding([p(2, 0)], "x", "y")])
      assert.notEqual(segmentsMeet(p(0, 0), p(2, h), p(0, h), p(2, 0), rounding), null);
  });

  test("allows for rounding alone at any size", (): void => {
    for (const size of [1e-7, 1e7]) {
      const at = (x: number, y: number): IAutoMovieVector2 => p(size * x, size * y);
      const meet = (...of: [IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2]) =>
        segmentsMeet(...of, planarRounding(of, "x", "y"));
      assert.equal(meet(at(0, 0), at(2, 2), at(0, 2), at(2, 0)), "cross");
      assert.equal(meet(at(0.1, 0.3), at(0.7, 2.1), at(0.3, 0.9), at(5, 0)), "touch");
      assert.equal(meet(at(0, 0), at(2, 0), at(1, 1e-6), at(1, 1)), null);
    }
  });
});
