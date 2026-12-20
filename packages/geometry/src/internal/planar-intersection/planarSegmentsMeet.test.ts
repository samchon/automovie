import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePlanarPoint } from "@automovie/interface";
import { planarSegmentsMeet } from "./planarSegmentsMeet";

const p = (x: number, y: number): IAutoMoviePlanarPoint => ({ x, y }) as IAutoMoviePlanarPoint;

describe("planarSegmentsMeet", () => {
  test("detects a proper crossing and rejects separated segments", () => {
    assert.equal(planarSegmentsMeet(p(0, 0), p(2, 2), p(0, 2), p(2, 0)), true);
    assert.equal(planarSegmentsMeet(p(0, 0), p(1, 1), p(0, 2), p(0.9, 1.1)), false);
    assert.equal(planarSegmentsMeet(p(0, 0), p(2, 0), p(0, 1), p(2, 1)), false);
  });

  test("counts an endpoint touching the other segment as meeting", () => {
    assert.equal(planarSegmentsMeet(p(0, 0), p(2, 0), p(1, 0), p(1, 5)), true);
    assert.equal(planarSegmentsMeet(p(0, 0), p(2, 0), p(2, 0), p(3, 1)), true);
  });

  test("meets collinear segments only where their spans overlap", () => {
    assert.equal(planarSegmentsMeet(p(0, 0), p(2, 0), p(1, 0), p(3, 0)), true);
    assert.equal(planarSegmentsMeet(p(0, 0), p(1, 0), p(2, 0), p(3, 0)), false);
  });

  test("answers the same with the segments swapped, including near misses and point segments", () => {
    const origin = p(0, 0);
    const end = p(2, 0);
    const middle = p(1, 0);
    for (const [a, b, c, d, expected] of [
      [origin, p(2, 2), p(0, 2), end, true],
      [origin, end, middle, p(1, 1), true],
      [origin, end, end, p(2, 1), true],
      [origin, end, middle, p(3, 0), true],
      // A segment that stops 1e-6 above the line misses it.
      [origin, end, p(1, 1e-6), p(1, 1), false],
      [origin, end, p(3, 0), p(4, 0), false],
      [origin, end, p(0, 1), p(2, 1), false],
      // A point segment meets where it lies on the other segment.
      [origin, end, middle, middle, true],
      [origin, end, p(3, 0), p(3, 0), false],
    ] as const) {
      assert.equal(planarSegmentsMeet(a, b, c, d), expected);
      assert.equal(planarSegmentsMeet(c, d, a, b), expected);
    }
  });
});
