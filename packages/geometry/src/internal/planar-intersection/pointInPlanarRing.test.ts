import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePlanarPoint } from "@automovie/interface";
import { pointInPlanarRing } from "./pointInPlanarRing";

const p = (x: number, y: number): IAutoMoviePlanarPoint => ({ x, y }) as IAutoMoviePlanarPoint;
const SQUARE: IAutoMoviePlanarPoint[] = [p(0, 0), p(2, 0), p(2, 2), p(0, 2)];
// An L: the square [0, 2]^2 without its upper-right quarter [1, 2]^2.
const L: IAutoMoviePlanarPoint[] = [p(0, 0), p(2, 0), p(2, 1), p(1, 1), p(1, 2), p(0, 2)];

describe("pointInPlanarRing", () => {
  test("decides inside and outside by the even-odd crossing rule in either winding", () => {
    assert.equal(pointInPlanarRing(p(1, 1), SQUARE), true);
    assert.equal(pointInPlanarRing(p(1, 1), [...SQUARE].reverse()), true);
    assert.equal(pointInPlanarRing(p(3, 1), SQUARE), false);
    assert.equal(pointInPlanarRing(p(-1, 1), [...SQUARE].reverse()), false);
  });

  test("excludes the notch of a concave ring", () => {
    assert.equal(pointInPlanarRing(p(1.5, 1.5), L), false);
    assert.equal(pointInPlanarRing(p(0.5, 1.5), L), true);
    assert.equal(pointInPlanarRing(p(1.5, 0.5), L), true);
  });

  test("crosses a skewed edge spanning the largest finite coordinates", () => {
    // The lower edge y = 2 x / MAX passes the origin, so it lies a subnormal
    // distance below (-1, 0), which is inside, and above (1, 0), which is out.
    const far: number = Number.MAX_VALUE;
    const skew: IAutoMoviePlanarPoint[] = [p(-far, -2), p(far, 2), p(far, 4), p(-far, 4)];
    for (const ring of [skew, [...skew].reverse()]) {
      assert.equal(pointInPlanarRing(p(-1, 0), ring), true);
      assert.equal(pointInPlanarRing(p(1, 0), ring), false);
    }
  });
});
