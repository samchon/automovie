import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readNaturalSplineJerk } from "./readNaturalSplineJerk";

/** 1.5 x^2 -/+ 0.5 x^3 on [-1, 1]: knot curvatures 0, 3, 0. */
const HALF_CUBIC: IAutoMovieNaturalCubicSpline = {
  xs: [-1, 0, 1],
  ys: [1, 0, 1],
  curvatures: [0, 3, 0],
};

describe("readNaturalSplineJerk", () => {
  test("reads the third derivative of the span on the knot's right", () => {
    // S''' = 3 left of the median and -3 from it on.
    const table: Array<[number, number]> = [
      [-1, 3],
      [-0.5, 3],
      [0, -3],
      [0.5, -3],
      [1, -3],
    ];
    for (const [x, jerk] of table)
      assert.equal(readNaturalSplineJerk(HALF_CUBIC, x), jerk, `x = ${x}`);
  });

  test("is zero beyond the end knots", () => {
    assert.equal(readNaturalSplineJerk(HALF_CUBIC, -1.5), 0);
    assert.equal(readNaturalSplineJerk(HALF_CUBIC, 1.5), 0);
  });
});
