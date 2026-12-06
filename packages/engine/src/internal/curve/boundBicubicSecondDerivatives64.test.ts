import type { AutoMovieBernsteinGrid64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boundBicubicSecondDerivatives64 } from "./boundBicubicSecondDerivatives64";

function grid(point: (row: number, column: number) => [number, number, number]): AutoMovieBernsteinGrid64 {
  return [0, 1, 2, 3].map((row) => [0, 1, 2, 3].map((column) => point(row, column))) as unknown as AutoMovieBernsteinGrid64;
}

describe("boundBicubicSecondDerivatives64", () => {
  test("bounds an affine cell by zero", () => {
    assert.deepEqual(boundBicubicSecondDerivatives64(grid((r, c) => [c, r, 2 * c - r])), [0, 0, 0]);
  });

  test("weights a pure second difference by 6 / 8", () => {
    // z = c^2 has the second difference 2 along every row: 6 * 2 / 8.
    assert.deepEqual(boundBicubicSecondDerivatives64(grid((r, c) => [c, r, c * c])), [1.5, 0, 0]);
    assert.deepEqual(boundBicubicSecondDerivatives64(grid((r, c) => [c, r, r * r])), [0, 0, 1.5]);
  });

  test("weights a mixed difference by 9 / 4", () => {
    // z = r c has the mixed difference 1 in every cell.
    assert.deepEqual(boundBicubicSecondDerivatives64(grid((r, c) => [c, r, r * c])), [0, 2.25, 0]);
  });

  test("refuses an overflowed difference", () => {
    const big: number = Number.MAX_VALUE;
    assert.throws(
      () => boundBicubicSecondDerivatives64(grid((r, c) => [c % 2 === 0 ? big : -big, r, 0])),
      /overflowed tensor derivative estimate/,
    );
  });
});
