import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sortedCuts } from "./sortedCuts";

describe("sortedCuts", () => {
  test("sorts the wall ends and opening edges numerically without duplicates", () => {
    assert.deepEqual(sortedCuts(4, [3, 1, 1, 0, 4]), [0, 1, 3, 4]);
    // Numeric, not lexicographic: 10 follows 9.
    assert.deepEqual(sortedCuts(10, [9, 2.5]), [0, 2.5, 9, 10]);
  });
});
