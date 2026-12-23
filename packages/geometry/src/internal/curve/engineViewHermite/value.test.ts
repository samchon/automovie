import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { value } from "./value";
import type { IAutoMovieViewHermite } from "../../../geometry/loft/IAutoMovieViewHermite";

describe("value", () => {
  // y = x^2 / 4 on [0, 2]: t = x / 2 and y = t^2, so c = [0, 1, 0, 0, 0].
  const curve: IAutoMovieViewHermite.ICurve = {
    xs: [0, 2],
    ys: [0, 1],
    first: [0, 1],
    second: [0.5, 0.5],
    coefficients: [[0, 1, 0, 0, 0]],
  };

  test("evaluates the quintic power form inside the span", () => {
    assert.equal(value(curve, 1), 0.25);
    assert.equal(value(curve, 0.5), 0.0625);
  });

  test("returns knot values exactly", () => {
    assert.equal(value(curve, 0), 0);
    assert.equal(value(curve, 2), 1);
  });

  test("extends along the end tangent outside the span", () => {
    assert.equal(value(curve, -1), 0);
    assert.equal(value(curve, 3), 2);
  });

  test("reads an interior knot from its later span", () => {
    const two: IAutoMovieViewHermite.ICurve = {
      xs: [0, 1, 2],
      ys: [0, 7, 9],
      first: [0, 0, 0],
      second: [0, 0, 0],
      coefficients: [
        [1, 0, 0, 0, 0],
        [2, 0, 0, 0, 0],
      ],
    };
    assert.equal(value(two, 1), 7);
    assert.equal(value(two, 1.5), 8);
  });
});
