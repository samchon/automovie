import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { solve3 } from "./solve3";

describe("solve3", () => {
  test("solves a system given by columns", () => {
    // Columns of [[2,0,1],[1,3,0],[0,1,4]]; x = (1, 2, 3) gives b = (5, 7, 14).
    assert.deepStrictEqual(solve3([2, 1, 0], [0, 3, 1], [1, 0, 4], [5, 7, 14]), [1, 2, 3]);
  });

  test("refuses coplanar columns", () => {
    assert.strictEqual(solve3([1, 0, 0], [0, 1, 0], [1, 1, 0], [1, 2, 3]), null);
  });

  test("refuses a determinant below 1e-14 of the column lengths' product", () => {
    assert.strictEqual(solve3([1, 0, 0], [0, 1, 0], [1, 0, 1e-15], [1, 1, 1]), null);
    assert.notStrictEqual(solve3([1, 0, 0], [0, 1, 0], [1, 0, 1e-13], [1, 1, 1]), null);
  });
});
