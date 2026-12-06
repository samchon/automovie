import type { IAutoMovieViewHermite } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { derivative } from "./derivative";

describe("derivative", () => {
  const curve: IAutoMovieViewHermite.ICurve = {
    xs: [0, 2],
    ys: [0, 1],
    first: [0, 1],
    second: [0.5, 0.5],
    coefficients: [[0, 1, 0, 0, 0]],
  };

  test("differentiates the power form in the source parameter", () => {
    // y = x^2 / 4: y' = x / 2, y'' = 1 / 2.
    assert.deepEqual(derivative(curve, 1), [0.5, 0.5]);
  });

  test("returns the stored knot jets at the knots", () => {
    assert.deepEqual(derivative(curve, 0), [0, 0.5]);
    assert.deepEqual(derivative(curve, 2), [1, 0.5]);
  });

  test("keeps the end slope and no curvature outside the span", () => {
    assert.deepEqual(derivative(curve, -1), [0, 0]);
    assert.deepEqual(derivative(curve, 5), [1, 0]);
  });
});
