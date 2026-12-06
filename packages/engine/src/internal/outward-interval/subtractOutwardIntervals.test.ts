import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { subtractOutwardIntervals } from "./subtractOutwardIntervals";

describe("subtractOutwardIntervals", () => {
  test("subtracts the opposite ends and widens outward", () => {
    // [5, 6] - [1, 2] = [3, 5]; below 3 the spacing is 2^-51, above 5 it is 2^-50.
    assert.deepEqual(subtractOutwardIntervals([5, 6], [1, 2]), [3 - 2 ** -51, 5 + 2 ** -50]);
  });

  test("keeps a difference that straddles zero ordered", () => {
    assert.deepEqual(subtractOutwardIntervals([1, 1], [1, 1]), [-Number.MIN_VALUE, Number.MIN_VALUE]);
  });
});
