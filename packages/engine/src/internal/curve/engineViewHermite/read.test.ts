import type { IAutoMovieViewHermite } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { read } from "./read";

describe("read", () => {
  const curve: IAutoMovieViewHermite.ICurve = {
    xs: [0, 2],
    ys: [0, 1],
    first: [0, 1],
    second: [0.5, 0.5],
    coefficients: [[0, 1, 0, 0, 0]],
  };

  test("reads value, slope and curvature of one span", () => {
    assert.deepEqual(read(curve, 1), [0.25, 0.5, 0.5]);
  });

  test("returns the stored knot data at the knots", () => {
    assert.deepEqual(read(curve, 0), [0, 0, 0.5]);
    assert.deepEqual(read(curve, 2), [1, 1, 0.5]);
  });

  test("extends linearly with zero curvature outside", () => {
    assert.deepEqual(read(curve, -2), [0, 0, 0]);
    assert.deepEqual(read(curve, 4), [3, 1, 0]);
  });
});
