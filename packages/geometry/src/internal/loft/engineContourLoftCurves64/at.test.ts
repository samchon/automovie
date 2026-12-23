import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "./at";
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

describe("at", () => {
  test("reads the point at an arc-length share of the closed polyline", () => {
    assert.deepEqual(at(rectangle, 0), [0, 0, 0]);
    assert.deepEqual(at(rectangle, 0.25), [3, 0, 0]);
    assert.deepEqual(at(rectangle, 0.5), [4, 2, 0]);
    // The closing edge runs from (0, 2) back to the origin.
    assert.deepEqual(at(rectangle, 0.875), [0, 1.5, 0]);
  });

  test("wraps the phase into one turn, negative phases included", () => {
    assert.deepEqual(at(rectangle, 1.25), at(rectangle, 0.25));
    assert.deepEqual(at(rectangle, -0.75), at(rectangle, 0.25));
  });

  test("reads a zero-width span as its start point", () => {
    const repeated: IAutoMovieContourLoftCurves64.ICurve = {
      points: [
        [0, 0, 0],
        [0, 0, 0],
        [2, 0, 0],
      ],
      cumulative: [0, 0, 2, 4],
      length: 4,
    };
    assert.deepEqual(at(repeated, 0), [0, 0, 0]);
    assert.deepEqual(at(repeated, 0.25), [1, 0, 0]);
  });
});
