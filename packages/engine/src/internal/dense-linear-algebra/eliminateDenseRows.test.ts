import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { eliminateDenseRows } from "./eliminateDenseRows";

describe("eliminateDenseRows", () => {
  test("pivots on the largest entry and leaves an upper-triangular matrix", () => {
    const matrix: number[][] = [
      [1, 2, 5],
      [3, 4, 11],
    ];
    const pivots: number[] = [];
    const factors: number[][] = [];
    assert.equal(eliminateDenseRows(matrix, 3, 4, pivots, factors), true);
    // Row 1 (|3| > |1|) becomes the pivot; the multiplier is 1/3.
    assert.deepEqual(pivots, [1, 1]);
    assert.deepEqual(factors, [[1 / 3], []]);
    assert.deepEqual(matrix[0], [3, 4, 11]);
    assert.equal(matrix[1]![0], 0);
    assert.ok(Math.abs(matrix[1]![1]! - 2 / 3) <= 1e-15 && Math.abs(matrix[1]![2]! - 4 / 3) <= 1e-15);
  });

  test("refuses a pivot no greater than 1e-14 of the largest entry", () => {
    assert.equal(eliminateDenseRows([[1, 2], [2, 4]], 2, 4), false);
    assert.equal(eliminateDenseRows([[1, 0], [0, 1e-15]], 2, 1), false);
    assert.equal(eliminateDenseRows([[1, 0], [0, 1e-13]], 2, 1), true);
  });
});
