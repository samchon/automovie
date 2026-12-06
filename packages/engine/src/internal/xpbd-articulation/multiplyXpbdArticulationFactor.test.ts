import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { multiplyXpbdArticulationFactor } from "./multiplyXpbdArticulationFactor";

describe("multiplyXpbdArticulationFactor", () => {
  test("multiplies a row-major six-by-six matrix by a six-vector", () => {
    const matrix = Array.from({ length: 36 }, (_, at: number): number => (at % 7 === 0 ? 2 : 0));
    matrix[5] = 1; // row 0, column 5
    matrix[30] = -1; // row 5, column 0
    assert.deepEqual(multiplyXpbdArticulationFactor(matrix, [1, 2, 3, 4, 5, 6]), [8, 4, 6, 8, 10, 11]);
  });
});
