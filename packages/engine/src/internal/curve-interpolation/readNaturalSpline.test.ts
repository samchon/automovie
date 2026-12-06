import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createNaturalSpline } from "./createNaturalSpline";
import { readNaturalSpline } from "./readNaturalSpline";

describe("readNaturalSpline", () => {
  test("reads an even spline's stationary median and mirrored jets", () => {
    // The half-cubic 1.5x² ∓ 0.5x³ has zero median slope and zero end curvature.
    const spline: IAutoMovieNaturalCubicSpline = {
      xs: [-1, 0, 1],
      ys: [1, 0, 1],
      curvatures: [0, 3, 0],
    };
    assert.deepEqual(readNaturalSpline(spline, 0), [0, 0, 3]);
    assert.deepEqual(readNaturalSpline(spline, 0.5), [0.3125, 1.125, 1.5]);
    assert.deepEqual(readNaturalSpline(spline, -0.5), [0.3125, -1.125, 1.5]);
  });

  test("reads every knot's own value exactly", () => {
    const xs: number[] = [0, 0.25, 0.6, 1];
    const ys: number[] = [1.1, 0.3, 0.9, 0.4];
    const spline: IAutoMovieNaturalCubicSpline = createNaturalSpline(xs, ys);
    assert.deepEqual(
      xs.map((x: number): number => readNaturalSpline(spline, x)[0]),
      ys,
    );
  });
});
