import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { tensionSegmentsWithinRange } from "./tensionSegmentsWithinRange";

describe("tensionSegmentsWithinRange", () => {
  const xs: number[] = [0, 1];
  const ys: number[] = [0, 1];

  test("admits a chord without curvature", () => {
    assert.equal(within(xs, ys, [0, 0], 0), true);
    assert.equal(within(xs, ys, [0, 0], 2), true);
  });

  test("admits a mild bend that stays between the knots", () => {
    // s(t) = t - (M / 2) t (1 - t) stays in [0, 1] for M = 0.5.
    assert.equal(within(xs, ys, [0.5, 0.5], 0), true);
  });

  test("rejects a bend past a tenth of the local variation", () => {
    // s(1/2) = 1/2 - 40/8 = -4.5 is below -0.1.
    assert.equal(within(xs, ys, [40, 40], 0), false);
    assert.equal(within(xs, ys, [-40, -40], 0), false);
  });

  test("allows a flat segment no overshoot at all", () => {
    // Every neighbouring rise is 0, so any bend leaves the range.
    assert.equal(within([0, 1], [2, 2], [1e-6, 1e-6], 0), false);
  });

  test("finds the turn of a cubic wherever it lies", () => {
    // t - (M / 2) t (1 - t) has its least value -(1 - M / 2)^2 / (2 M) at 1/2 - 1/M, which is
    // -1/10 for M = 2.4 + sqrt(1.76). Sixteenths of the segment miss that by 6e-4.
    const most: number = 2.4 + Math.sqrt(1.76);
    for (const side of [1, -1]) {
      assert.equal(within(xs, ys, [side * most * (1 - 1e-9), side * most * (1 - 1e-9)], 0), true);
      assert.equal(within(xs, ys, [side * most * (1 + 1e-9), side * most * (1 + 1e-9)], 0), false);
    }
  });

  test("finds the turn of a segment under tension wherever it lies", () => {
    for (const tension of [0.01, 1, 7, 30]) {
      // The least value of t + M / T^2 (cosh(T (t - 1/2)) / cosh(T / 2) - 1), where its slope is zero.
      const least = (m: number): number => {
        const t: number = 0.5 - Math.asinh((tension * Math.cosh(tension / 2)) / m) / tension;
        return t + (m / tension ** 2) * (Math.cosh(tension * (t - 0.5)) / Math.cosh(tension / 2) - 1);
      };
      let [low, high]: [number, number] = [3 * Math.max(1, tension), 100 * tension ** 2 + 100];
      for (let i: number = 0; i < 60; ++i) {
        const middle: number = (low + high) / 2;
        if (least(middle) < -0.1) high = middle;
        else low = middle;
      }
      assert.equal(within(xs, ys, [low * (1 - 1e-6), low * (1 - 1e-6)], tension), true, `tension ${tension}`);
      assert.equal(within(xs, ys, [low * (1 + 1e-6), low * (1 + 1e-6)], tension), false, `tension ${tension}`);
    }
  });
});

function within(
  xs: number[],
  ys: number[],
  m: number[],
  tension: number,
): boolean {
  return tensionSegmentsWithinRange(xs, ys, m, xs.length, 0, tension);
}
