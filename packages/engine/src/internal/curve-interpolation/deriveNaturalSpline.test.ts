import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { deriveNaturalSpline } from "./deriveNaturalSpline";

describe("deriveNaturalSpline", () => {
  test("reads the slope and curvature of the span holding the abscissa", () => {
    // 1.5 x^2 -/+ 0.5 x^3: S'(x) = 3x -/+ 1.5x^2, S''(x) = 3 -/+ 3x.
    const spline: IAutoMovieNaturalCubicSpline = {
      xs: [-1, 0, 1],
      ys: [1, 0, 1],
      curvatures: [0, 3, 0],
    };
    assert.deepEqual(
      [-0.5, 0, 0.5].map((x: number): [number, number] =>
        deriveNaturalSpline(spline, x),
      ),
      [
        [-1.125, 1.5],
        [0, 3],
        [1.125, 1.5],
      ],
    );
  });
});
