import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { solidChartCrosses } from "./solidChartCrosses";

describe("solidChartCrosses", () => {
  test("accepts only a proper crossing of two segments", () => {
    assert.equal(solidChartCrosses([0, 0], [2, 2], [0, 2], [2, 0]), true);
    // Sharing an endpoint is not proper.
    assert.equal(solidChartCrosses([0, 0], [2, 2], [2, 2], [3, 0]), false);
    // An endpoint on the other segment's interior is not proper.
    assert.equal(solidChartCrosses([0, 0], [2, 2], [1, 1], [3, 0]), false);
    // Parallel and disjoint.
    assert.equal(solidChartCrosses([0, 0], [2, 0], [0, 1], [2, 1]), false);
    // The lines cross beyond the segments.
    assert.equal(solidChartCrosses([0, 0], [1, 1], [3, 0], [2, 1]), false);
  });
});
