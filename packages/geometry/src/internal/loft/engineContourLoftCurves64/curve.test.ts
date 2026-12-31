import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { curve } from "./curve";

describe("curve", () => {
  test("indexes a closed polyline by cumulative arc length, closing edge included", () => {
    assert.deepEqual(
      curve([
        [0, 0, 0],
        [4, 0, 0],
        [4, 2, 0],
        [0, 2, 0],
      ]),
      {
        points: [
          [0, 0, 0],
          [4, 0, 0],
          [4, 2, 0],
          [0, 2, 0],
        ],
        cumulative: [0, 4, 6, 10, 12],
        length: 12,
      },
    );
  });

  test("measures a single point as a zero-length loop", () => {
    assert.deepEqual(curve([[1, 2, 3]]), { points: [[1, 2, 3]], cumulative: [0, 0], length: 0 });
  });

  test("throws for finite edges whose sum exceeds binary64", () => {
    // Two edges join the two points, one out and one back.
    const fits: number = 0.4 * Number.MAX_VALUE;
    assert.equal(curve([[0, 0, 0], [fits, 0, 0]]).length, 2 * fits);
    assert.throws(
      () => curve([[0, 0, 0], [0.6 * Number.MAX_VALUE, 0, 0]]),
      /^RangeError: The contour perimeter is not representable$/,
    );
  });
});
