import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { derivative } from "./derivative";
import type { IAutoMovieViewHermite } from "../../../geometry/loft/IAutoMovieViewHermite";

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
