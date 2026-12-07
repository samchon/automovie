import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { interpolateStationHermite } from "./interpolateStationHermite";

describe("interpolateStationHermite", () => {
  test("interpolates every component of the lower end's value array", () => {
    // Component k: a.value + 10 a.slope + 1000 b.curvature + 10^4 b.slope
    // + 10^5 b.value.
    assert.deepEqual(
      interpolateStationHermite(
        { value: [1, 2], slope: [3, 4] },
        { value: [5, 6], slope: [7, 8], curvature: [9, 10] },
        [1, 10, 100, 1000, 10000, 100000],
      ),
      [579031, 690042],
    );
  });
});
