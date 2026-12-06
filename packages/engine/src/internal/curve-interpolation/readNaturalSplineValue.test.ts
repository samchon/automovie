import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createNaturalSpline } from "./createNaturalSpline";
import { readNaturalSplineValue } from "./readNaturalSplineValue";

/** 1.5 x^2 -/+ 0.5 x^3 on [-1, 1]: knot curvatures 0, 3, 0. */
const HALF_CUBIC: IAutoMovieNaturalCubicSpline = {
  xs: [-1, 0, 1],
  ys: [1, 0, 1],
  curvatures: [0, 3, 0],
};

describe("readNaturalSplineValue", () => {
  test("reads the span's cubic inside it", () => {
    // 1.5 (0.5)^2 - 0.5 (0.5)^3 = 0.3125, mirrored on the left.
    assert.equal(readNaturalSplineValue(HALF_CUBIC, 0.5, 1), 0.3125);
    assert.equal(readNaturalSplineValue(HALF_CUBIC, -0.5, 0), 0.3125);
  });

  test("returns both knots of its span exactly", () => {
    // On these knots the cubic read at t = h rounds 1 ulp off the knot value.
    const spline: IAutoMovieNaturalCubicSpline = createNaturalSpline(
      [0, 0.25, 0.6, 1],
      [1.1, 0.3, 0.9, 0.4],
    );
    for (let k: number = 0; k < 3; k++) {
      assert.equal(readNaturalSplineValue(spline, spline.xs[k]!, k), spline.ys[k]);
      assert.equal(
        readNaturalSplineValue(spline, spline.xs[k + 1]!, k),
        spline.ys[k + 1],
      );
    }
  });

  test("continues straight along the end tangents beyond the end knots", () => {
    // The end slopes are -1.5 at x = -1 and 1.5 at x = 1.
    assert.equal(readNaturalSplineValue(HALF_CUBIC, -2, 0), 2.5);
    assert.equal(readNaturalSplineValue(HALF_CUBIC, 2, 1), 2.5);
  });
});
