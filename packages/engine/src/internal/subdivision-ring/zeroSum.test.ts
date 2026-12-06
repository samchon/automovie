import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { zeroSum } from "./zeroSum";

describe("zeroSum", () => {
  test("subtracts the mean so the entries sum to zero", () => {
    assert.deepEqual(zeroSum([1, 2, 3, 6]), [-2, -1, 0, 3]);
    assert.deepEqual(zeroSum([5, 5]), [0, 0]);
  });
});
