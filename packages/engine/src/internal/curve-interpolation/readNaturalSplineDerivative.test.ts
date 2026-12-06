import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readNaturalSplineDerivative } from "./readNaturalSplineDerivative";

/** 1.5 x^2 -/+ 0.5 x^3 on [-1, 1]: knot curvatures 0, 3, 0. */
const HALF_CUBIC: IAutoMovieNaturalCubicSpline = {
  xs: [-1, 0, 1],
  ys: [1, 0, 1],
  curvatures: [0, 3, 0],
};

describe("readNaturalSplineDerivative", () => {
  test("reads the span's slope and curvature inside it and at its knots", () => {
    // S' = 3x - 1.5x^2 and S'' = 3 - 3x on the right span.
    assert.deepEqual(readNaturalSplineDerivative(HALF_CUBIC, 0.5, 1), [1.125, 1.5]);
    assert.deepEqual(readNaturalSplineDerivative(HALF_CUBIC, 0, 1), [0, 3]);
    assert.deepEqual(readNaturalSplineDerivative(HALF_CUBIC, 1, 1), [1.5, 0]);
    // S' = 3x + 1.5x^2 and S'' = 3 + 3x on the left span.
    assert.deepEqual(readNaturalSplineDerivative(HALF_CUBIC, -0.5, 0), [-1.125, 1.5]);
  });

  test("holds the end slope and drops the curvature beyond the end knots", () => {
    assert.deepEqual(readNaturalSplineDerivative(HALF_CUBIC, 2, 1), [1.5, 0]);
    assert.deepEqual(readNaturalSplineDerivative(HALF_CUBIC, -2, 0), [-1.5, 0]);
  });
});
