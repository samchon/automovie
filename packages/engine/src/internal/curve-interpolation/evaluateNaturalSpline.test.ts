import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createNaturalSpline } from "./createNaturalSpline";
import { evaluateNaturalSpline } from "./evaluateNaturalSpline";

describe("evaluateNaturalSpline", () => {
  test("reads every knot's own value exactly, the last one included", () => {
    // The spline interpolates its knots, so each read there is the knot value
    // itself, not a cubic that rounds near it.
    const xs: number[] = [0, 0.25, 0.6, 1];
    const ys: number[] = [1.1, 0.3, 0.9, 0.4];
    const spline: IAutoMovieNaturalCubicSpline = createNaturalSpline(xs, ys);
    assert.deepEqual(
      xs.map((x: number): number => evaluateNaturalSpline(spline, x)),
      ys,
    );
  });

  test("reads the half cubic between and beyond its knots", () => {
    const spline: IAutoMovieNaturalCubicSpline = {
      xs: [-1, 0, 1],
      ys: [1, 0, 1],
      curvatures: [0, 3, 0],
    };
    assert.deepEqual(
      [-2, -0.5, 0.5, 2].map((x: number): number =>
        evaluateNaturalSpline(spline, x),
      ),
      [2.5, 0.3125, 0.3125, 2.5],
    );
  });
});
