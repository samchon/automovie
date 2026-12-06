import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { times } from "./times";

describe("times", () => {
  test("is Jᵀr over the selected columns", () => {
    const J = [
      [1, 2, 3],
      [4, 5, 6],
    ];
    // r = (1, -1): column 1 gives 2 - 5, column 2 gives 3 - 6.
    assert.deepEqual(times(J, [1, 2], [1, -1]), [-3, -3]);
  });
});
