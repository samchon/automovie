import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryCubicPieceOperations as Cubic } from "../../index";

describe("cubicHullBounds and cubicArcLength3", (): void => {
  test("cubicHullBounds conservatively encloses exact cubicRange and velocity magnitude", (): void => {
    const c: Float64Array = Float64Array.of(1, -2, 3, -1);
    const seconds: number = 2;
    const hull = Cubic.cubicHullBounds(c, 0, seconds);
    const exact = Cubic.cubicRange(c, 0, 0, seconds, 0);
    const exactRate = Cubic.cubicRange(c, 0, 0, seconds, 1);
    assert.ok(hull.min <= exact.least + 1e-12);
    assert.ok(hull.max >= exact.greatest - 1e-12);
    assert.ok(
      hull.maxAbsRate >=
        Math.max(Math.abs(exactRate.least), Math.abs(exactRate.greatest)) - 1e-12,
    );
  });

  test("cubicArcLength3 matches exact length of a 3D line and smooth parabolic arc", (): void => {
    // Line (1 + 3u, -2 + 4u, 5 + 12u) on [0, 2]: speed = 13, length = 26.
    const cx: Float64Array = Float64Array.of(1, 3, 0, 0);
    const cy: Float64Array = Float64Array.of(-2, 4, 0, 0);
    const cz: Float64Array = Float64Array.of(5, 12, 0, 0);
    assert.ok(Math.abs(Cubic.cubicArcLength3(cx, 0, cy, 0, cz, 0, 0, 2) - 26) < 1e-12);

    // Quadratic curve (u, u^2, 0) on [0, 1]: exact arc length is (sqrt(5)/2 + asinh(2)/4) ~= 1.4789428575.
    const qx: Float64Array = Float64Array.of(0, 1, 0, 0);
    const qy: Float64Array = Float64Array.of(0, 0, 1, 0);
    const qz: Float64Array = Float64Array.of(0, 0, 0, 0);
    const exactArc: number = 0.5 * Math.sqrt(5) + 0.25 * Math.asinh(2);
    assert.ok(Math.abs(Cubic.cubicArcLength3(qx, 0, qy, 0, qz, 0, 0, 1) - exactArc) < 5e-4);
  });
});
