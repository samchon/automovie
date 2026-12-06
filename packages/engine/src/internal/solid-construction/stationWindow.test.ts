import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { stationWindow } from "./stationWindow";

describe("stationWindow", () => {
  test("holds one through the first half of the limit and zero past it", () => {
    assert.deepEqual(stationWindow(0.5, 2), [1, 0, 0, 0, 0, 0]);
    assert.deepEqual(stationWindow(2, 2), [0, 0, 0, 0, 0, 0]);
  });

  test("falls in the station only, through one half at three quarters of the limit", () => {
    // The curvature crosses zero there as -60 t r (1 - 2t) = -0.
    assert.deepEqual(stationWindow(1.5, 2), [0.5, -1.875, 0, -0, 0, 0]);
  });
});
