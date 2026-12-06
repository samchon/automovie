import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { solidChartImages } from "./solidChartImages";

describe("solidChartImages", () => {
  test("reads one sheet without a period", () => {
    assert.deepEqual(solidChartImages(3, 100, undefined), [0]);
  });

  test("centres five images on the nearest period shift", () => {
    // (7.5 - 0.5) / 2 = 3.5 rounds to 4.
    assert.deepEqual(solidChartImages(0.5, 7.5, 2), [2, 3, 4, 5, 6]);
    // (0 - 5) / 2 = -2.5 rounds toward +infinity, to -2.
    assert.deepEqual(solidChartImages(5, 0, 2), [-4, -3, -2, -1, 0]);
  });
});
