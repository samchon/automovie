import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { isOnSolidChartSegment } from "./isOnSolidChartSegment";

describe("isOnSolidChartSegment", () => {
  test("accepts points on the closed segment", () => {
    assert.equal(isOnSolidChartSegment([0, 0], [4, 2], [2, 1]), true);
    assert.equal(isOnSolidChartSegment([0, 0], [4, 2], [4, 2]), true);
  });

  test("refuses collinear points past the ends and points off the line", () => {
    assert.equal(isOnSolidChartSegment([0, 0], [4, 2], [6, 3]), false);
    assert.equal(isOnSolidChartSegment([0, 0], [4, 2], [2, 1 + 2 ** -50]), false);
  });
});
