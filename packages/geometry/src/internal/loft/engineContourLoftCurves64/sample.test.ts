import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { sample } from "./sample";
import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";

/** A 4 × 2 mm rectangle, 12 mm around, starting at the origin. */
const rectangle: IAutoMovieContourLoftCurves64.ICurve = {
  points: [
    [0, 0, 0],
    [4, 0, 0],
    [4, 2, 0],
    [0, 2, 0],
  ],
  cumulative: [0, 4, 6, 10, 12],
  length: 12,
};

describe("sample", () => {
  test("reads evenly spaced arc-length phases from the start", () => {
    assert.deepEqual(sample(rectangle, 4), [
      [0, 0, 0],
      [3, 0, 0],
      [4, 2, 0],
      [1, 2, 0],
    ]);
  });

  test("shifts every phase by the offset", () => {
    assert.deepEqual(sample(rectangle, 4, 0.125), [
      [1.5, 0, 0],
      [4, 0.5, 0],
      [2.5, 2, 0],
      [0, 1.5, 0],
    ]);
  });

  test("returns no point for a zero count", () => {
    assert.deepEqual(sample(rectangle, 0), []);
  });
});
