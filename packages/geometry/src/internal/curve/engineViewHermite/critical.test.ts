import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { critical } from "./critical";
import type { IAutoMovieViewHermite } from "../../../geometry/loft/IAutoMovieViewHermite";

describe("critical", () => {
  test("maps an interior zero slope to the source parameter", () => {
    // p(t) = -t + t^2 has p'(1/2) = 0; the span [0, 4] puts it at x = 2.
    const curve: IAutoMovieViewHermite.ICurve = {
      xs: [0, 4],
      ys: [0, 0],
      first: [-0.25, 0.25],
      second: [0.125, 0.125],
      coefficients: [[-1, 1, 0, 0, 0]],
    };
    const roots: number[] = critical(curve);
    assert.equal(roots.length, 1);
    assert.ok(Math.abs(roots[0]! - 2) < 1e-12);
  });

  test("finds none on a monotone span or a constant span", () => {
    const curve: IAutoMovieViewHermite.ICurve = {
      xs: [0, 1, 2],
      ys: [0, 1, 1],
      first: [1, 0, 0],
      second: [0, 0, 0],
      coefficients: [
        [1, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
      ],
    };
    assert.deepEqual(critical(curve), []);
  });
});
