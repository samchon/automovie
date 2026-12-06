import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { solve2 } from "./solve2";

describe("solve2", () => {
  test("solves a general 2 by 2 system", () => {
    // [[2, 1], [1, 3]] (1, 2) = (4, 7).
    assert.deepStrictEqual(solve2(2, 1, 1, 3, [4, 7]), [1, 2]);
  });

  test("refuses a singular matrix", () => {
    assert.strictEqual(solve2(1, 2, 2, 4, [1, 2]), null);
  });

  test("refuses a determinant below 1e-14 of |ad| + |bc|", () => {
    assert.strictEqual(solve2(1, 1, 1, 1 + 1e-15, [1, 1]), null);
    assert.notStrictEqual(solve2(1, 1, 1, 1 + 1e-12, [1, 1]), null);
  });
});
