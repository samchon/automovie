import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareMotionCurveRate } from "./prepareMotionCurveRate";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} ${expected}`);
}

describe("prepareMotionCurveRate", () => {
  test("reads a straight path's speed in space", () => {
    // (0, 0, 0) to (3, 4, 0) in one second.
    const rate = prepareMotionCurveRate({
      times: [0, 1],
      width: 3,
      degree: 1,
      coefficients: [0, 3, 0, 4, 0, 0],
    });
    near(rate(0, 1), 5);
    near(rate(0.25, 0.25), 5);
  });

  test("covers a path that returns to where it began", () => {
    // 4 u (1 - u) travels 2 although it ranges over 1, at 4 per second.
    const rate = prepareMotionCurveRate({
      times: [0, 1],
      width: 1,
      degree: 3,
      coefficients: [0, 4, -4, 0],
    });
    near(rate(0, 1), 4);
    near(rate(0.5, 0.5), 0);
    near(rate(0.25, 0.5), 2);
  });

  test("bounds the sampled speed of a quintic and tightens on shorter spans", () => {
    // 10 u^3 - 15 u^4 + 6 u^5 over two seconds peaks at 15/8 per unit clock.
    const curve: IAutoMovieMotionHumanPreparedCurve = {
      times: [0, 2],
      width: 1,
      degree: 5,
      coefficients: [0, 0, 0, 10 / 8, -15 / 16, 6 / 32],
    };
    const rate = prepareMotionCurveRate(curve);
    const speed = (t: number): number => (15 * (t / 2) ** 2 * (1 - t / 2) ** 2);
    near(speed(1), 15 / 16);
    for (const parts of [1, 4, 64])
      for (let i: number = 0; i < parts; ++i) {
        const from: number = (2 * i) / parts;
        const to: number = (2 * (i + 1)) / parts;
        const bound: number = rate(from, to);
        for (let k: number = 0; k <= 20; ++k)
          assert.ok(bound >= speed(from + ((to - from) * k) / 20) - 1e-12);
        if (parts === 64) assert.ok(bound <= 1.001 * (15 / 16));
      }
  });

  test("counts both segments at a key and nothing outside the keys", () => {
    const rate = prepareMotionCurveRate({
      times: [0, 1, 3],
      width: 1,
      degree: 1,
      coefficients: [0, 2, 2, -0.5],
    });
    near(rate(0, 0.5), 2);
    near(rate(1, 1), 2);
    near(rate(1.5, 3), 0.5);
    assert.equal(rate(4, 5), 0);
  });
});
