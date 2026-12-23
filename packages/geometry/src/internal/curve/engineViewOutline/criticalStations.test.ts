import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { criticalStations } from "./criticalStations";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";

// f(x) = 3x - 3x^2 on [0, 1]: f(0) = f(1) = 0 and f'' = -6 throughout, so
// its only stationary point is x = 1/2.
function parabola(
  parameter: IAutoMovieViewOutline.IOutline["parameter"],
): IAutoMovieViewOutline.IOutline {
  return {
    knots: [],
    domain: [0, 1],
    ends: {},
    parameter,
    spline: { xs: [0, 1], ys: [0, 0], curvatures: [-6, -6] },
  };
}

describe("criticalStations", () => {
  test("finds the interior zero slope of a natural-spline span", () => {
    assert.deepEqual(criticalStations(parabola(undefined)), [0.5]);
  });

  test("inverts the source parameter to a station", () => {
    // x = sqrt(s) about the bottom pole 0, so x = 1/2 is s = 1/4.
    assert.deepEqual(
      criticalStations(parabola({ type: "root", pole: 0, end: "bottom" })),
      [0.25],
    );
  });

  test("finds none on a straight span", () => {
    assert.deepEqual(
      criticalStations({
        ...parabola(undefined),
        spline: { xs: [0, 1, 2], ys: [0, 1, 3], curvatures: [0, 0, 0] },
      }),
      [],
    );
  });

  test("reads a Hermite curve's critical points when present", () => {
    // p(t) = -t + t^2 on [0, 4] turns at x = 2.
    const roots: number[] = criticalStations({
      ...parabola(undefined),
      hermite: {
        xs: [0, 4],
        ys: [0, 0],
        first: [-0.25, 0.25],
        second: [0.125, 0.125],
        coefficients: [[-1, 1, 0, 0, 0]],
      },
    });
    assert.equal(roots.length, 1);
    assert.ok(Math.abs(roots[0]! - 2) < 1e-12);
  });
});
