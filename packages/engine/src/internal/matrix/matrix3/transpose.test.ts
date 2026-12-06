import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { transpose } from "./transpose";

describe("transpose", () => {
  test("swaps rows and columns, and twice is the identity", () => {
    const matrix: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    assert.deepStrictEqual(transpose(matrix), [1, 4, 7, 2, 5, 8, 3, 6, 9]);
    assert.deepStrictEqual(transpose(transpose(matrix)), matrix);
  });

  test("refuses an incomplete matrix", () => {
    assert.throws(() => transpose([1, 2, 3, 4]), /complete row-major/);
  });
});
