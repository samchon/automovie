import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { incircleSolidChart } from "./incircleSolidChart";
import { orientSolidChart } from "./orientSolidChart";

describe("incircleSolidChart", () => {
  test("distinguishes the centre and boundary of a circle at representable scales", () => {
    for (const radius of [8 * Number.MIN_VALUE, 1, Number.MAX_VALUE]) {
      const a: AutoMovieVector2Tuple = [-radius, -radius];
      const b: AutoMovieVector2Tuple = [radius, -radius];
      const c: AutoMovieVector2Tuple = [radius, radius];
      assert.equal(orientSolidChart(a, b, c), 1);
      assert.equal(incircleSolidChart(a, b, c, [0, -0]), 1);
      assert.equal(incircleSolidChart(c, b, a, [0, 0]), -1);
      assert.equal(incircleSolidChart(a, b, c, [-radius, radius]), 0);
    }
  });

  test("moves the fourth corner of a square one representable step inward and outward with exact signs", () => {
    const a: AutoMovieVector2Tuple = [0, 0];
    const b: AutoMovieVector2Tuple = [1, 0];
    const c: AutoMovieVector2Tuple = [1, 1];
    const onCircle: AutoMovieVector2Tuple = [0, 1];
    const outward: AutoMovieVector2Tuple = [0, 1 + Number.EPSILON];
    const inward: AutoMovieVector2Tuple = [0, 1 - Number.EPSILON / 2];
    assert.equal(incircleSolidChart(a, b, c, onCircle), 0);
    assert.ok(incircleSolidChart(a, b, c, outward) < 0);
    assert.ok(incircleSolidChart(a, b, c, inward) > 0);
    // Reversed winding flips both nonzero signs; signed zero stays on the boundary.
    assert.ok(incircleSolidChart(c, b, a, outward) > 0);
    assert.ok(incircleSolidChart(c, b, a, inward) < 0);
    // A negative zero coordinate remains a boundary point.
    assert.equal(incircleSolidChart(a, b, c, [-0, 1]), 0);
    assert.equal(incircleSolidChart(a, b, c, [0, 1]), 0);
    // Adjacent representable steps at extreme scales keep exact inward/outward signs.
    const buffer = new ArrayBuffer(8);
    const f64 = new Float64Array(buffer);
    const u64 = new BigUint64Array(buffer);
    const nextUp = (x: number): number => {
      if (x === 0) return Number.MIN_VALUE;
      f64[0] = x;
      u64[0] += x > 0 ? 1n : -1n;
      return f64[0]!;
    };
    const nextDown = (x: number): number => -nextUp(-x);
    for (const scale of [2 ** 500, 2 ** -500]) {
      const p0: AutoMovieVector2Tuple = [0, 0];
      const p1: AutoMovieVector2Tuple = [scale, 0];
      const p2: AutoMovieVector2Tuple = [scale, scale];
      const onCircle: AutoMovieVector2Tuple = [0, scale];
      const outPoint: AutoMovieVector2Tuple = [nextDown(0), scale];
      const inPoint: AutoMovieVector2Tuple = [nextUp(0), scale];
      assert.equal(incircleSolidChart(p0, p1, p2, onCircle), 0, `boundary at ${scale}`);
      assert.ok(incircleSolidChart(p0, p1, p2, outPoint) < 0, `outward at ${scale}`);
      assert.ok(incircleSolidChart(p0, p1, p2, inPoint) > 0, `inward at ${scale}`);
    }
  });
});
