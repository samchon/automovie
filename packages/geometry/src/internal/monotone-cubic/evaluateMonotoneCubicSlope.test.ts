import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { evaluateMonotoneCubicSlope } from "./evaluateMonotoneCubicSlope";
import { prepareMonotone } from "./prepareMonotone";

describe("evaluateMonotoneCubicSlope", () => {
  const xs: number[] = [0, 1, 3];
  const ys: number[] = [0, 4, 4];
  const slopes: number[] = [2, -1, 3];

  function near(period: number, x: number, expected: number): void {
    const slope: number = evaluateMonotoneCubicSlope(xs, ys, slopes, 3, period, x);
    assert.ok(Math.abs(slope - expected) <= 1e-14, `at ${x}: ${slope} instead of ${expected}`);
  }

  // At a share s of a segment the derivative is 6s(1 - s) times the secant, plus
  // 3s² - 4s + 1 times the first slope and 3s² - 2s times the second one.
  test("differentiates the Hermite cubic inside spans of different widths", () => {
    near(0, 0.5, 1.5 * 4 - 0.25 * 2 + 0.25);
    near(0, 1.5, -0.1875 - 0.3125 * 3);
  });

  test("gives the slope of each knot at it and holds the end slopes beyond an open curve", () => {
    for (const [x, expected] of [[-5, 2], [0, 2], [1, -1], [3, 3], [9, 3]] as const) near(0, x, expected);
  });

  test("closes the period from the last knot to the first and repeats", () => {
    // The span from 3 to 4 falls from 4 to 0 and leaves with the slopes 3 and 2.
    for (const x of [3.5, 7.5, -0.5]) near(4, x, -1.5 * 4 - 0.25 * 3 - 0.25 * 2);
    for (const x of [0, 4, -4]) near(4, x, 2);
  });

  test("is flat through one knot", () => {
    assert.equal(evaluateMonotoneCubicSlope([2], [7], [5], 1, 0, 3), 0);
  });

  test("belongs to the curve that a prepared interpolant evaluates", () => {
    // On [1, 2] the values 1 and 3 have the limited slopes 1.5 and 0.
    const { value, slope } = prepareMonotone({ knots: [0, 1, 2, 3], values: [0, 1, 3, 3] });
    assert.ok(Math.abs(value(1.5) - 2.1875) <= 1e-14);
    assert.ok(Math.abs(slope(1.5) - 2.625) <= 1e-14);
    assert.deepEqual([slope(0), slope(3)], [1, 0]);
  });
});
