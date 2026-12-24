import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { read } from "./read";
import type { IAutoMovieViewHermite } from "../../../geometry/loft/IAutoMovieViewHermite";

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

  test("a single supplied jet defines no span for a third derivative", () => {
    const point: IAutoMovieViewHermite.ICurve = {
      xs: [1], ys: [2], first: [3], second: [4], coefficients: [],
    };
    assert.throws(() => read(point, 1, true), RangeError);
  });

  test("returns the stored knot data at the knots", () => {
    assert.deepEqual(read(curve, 0), [0, 0, 0.5]);
    assert.deepEqual(read(curve, 2), [1, 1, 0.5]);
  });

  test("extends linearly with zero curvature outside", () => {
    assert.deepEqual(read(curve, -2), [0, 0, 0]);
    assert.deepEqual(read(curve, 4), [3, 1, 0]);
  });

  test("a C2 knot owns the outgoing tangent jet up to the last span", () => {
    // Constant up to x=1, then (x-1)^3 + (x-1)^5 on a span of length two.
    const path: IAutoMovieViewHermite.ICurve = {
      xs: [0, 1, 3],
      ys: [0, 0, 40],
      first: [0, 0, 92],
      second: [0, 0, 172],
      coefficients: [[0, 0, 0, 0, 0], [0, 0, 8, 0, 32]],
    };
    assert.deepEqual(read(path, 0.5, true), [0, 0, 0, 0]);
    assert.deepEqual(read(path, 1, true), [0, 0, 0, 6]);
    assert.deepEqual(read(path, 2, true), [2, 8, 26, 66]);
    assert.deepEqual(read(path, 3, true), [40, 92, 172, 246]);
    assert.deepEqual(read(path, 4, true), [132, 92, 0, 0]);
  });
});
