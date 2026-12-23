import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { eliminateDenseRows } from "./eliminateDenseRows";

describe("eliminateDenseRows", () => {
  test("pivots on the largest entry and leaves the factors below the diagonal", () => {
    const matrix: number[][] = [
      [1, 2, 5],
      [3, 4, 11],
    ];
    const order: number[] = [0, 1];
    assert.equal(eliminateDenseRows(matrix, 3, order), true);
    // Row 1 (|3| > |1|) becomes the pivot; the multiplier is 1/3.
    assert.deepEqual(order, [1, 0]);
    assert.deepEqual(matrix[0], [3, 4, 11]);
    assert.equal(matrix[1]![0], 1 / 3);
    assert.ok(Math.abs(matrix[1]![1]! - 2 / 3) <= 1e-15 && Math.abs(matrix[1]![2]! - 4 / 3) <= 1e-15);
  });

  test("refuses a pivot that rounding leaves of zero", () => {
    assert.equal(eliminateDenseRows([[1, 2], [2, 4]], 2), false);
    assert.equal(eliminateDenseRows([[0, 1], [0, 2]], 2), false);
    assert.equal(eliminateDenseRows([[1, 1], [1, 1 + 1e-15]], 2), false);
    assert.equal(eliminateDenseRows([[1, 1], [1, 1 + 1e-13]], 2), true);
    // Nothing was taken from this small pivot, so it is exact.
    assert.equal(eliminateDenseRows([[1, 0], [0, 1e-15]], 2), true);
  });
});
