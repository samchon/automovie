import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareRangeHumanSegment } from "./prepareRangeHumanSegment";

/** Whether two numbers agree to 1e-12. */
function near(got: number, expected: number): boolean {
  return Math.abs(got - expected) < 1e-12;
}

test("reads a linear segment's exact change over the window", () => {
  const curve: IAutoMovieMotionHumanPreparedCurve = {
    times: [0, 2],
    width: 1,
    degree: 1,
    coefficients: [3, -2],
  };
  assert.ok(near(prepareRangeHumanSegment(curve, 0, 0)(0.5, 1.5), 2));
});

test("bounds a cubic segment by its Bernstein control hull", () => {
  // u^2 - u over [0, 1] spans 1/4; its cubic controls 0, -1/3, -1/3, 0 span 1/3.
  const curve: IAutoMovieMotionHumanPreparedCurve = {
    times: [0, 1],
    width: 1,
    degree: 3,
    coefficients: [0, -1, 1, 0],
  };
  const range = prepareRangeHumanSegment(curve, 0, 0);
  assert.ok(near(range(0, 1), 1 / 3), `${range(0, 1)}`);
  // The second half, v^2/4 - 1/4 on its own unit, has controls -1/4, -1/4, -1/6, 0.
  assert.ok(near(range(0.5, 1), 0.25), `${range(0.5, 1)}`);
});
