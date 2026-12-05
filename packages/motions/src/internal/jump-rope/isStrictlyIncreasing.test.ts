import { isStrictlyIncreasing } from "./isStrictlyIncreasing";

import { assert, test } from "../../../../../test/src/support/unit";

test("admits samples that each exceed the one before", () => {
  for (const times of [[], [3], [0, 1e-12], [-2, 0, 0.5, 7]])
    assert.equal(isStrictlyIncreasing(times), true, `${times}`);
});

test("refuses a repeated or reversed instant anywhere", () => {
  for (const times of [
    [0, 0],
    [0, 1, 1, 2],
    [0, 2, 1],
    [1, 0],
    // Signed zeros compare equal.
    [-0, 0],
  ])
    assert.equal(isStrictlyIncreasing(times), false, `${times}`);
});
