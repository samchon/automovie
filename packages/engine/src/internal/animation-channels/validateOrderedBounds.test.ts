import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateOrderedBounds } from "./validateOrderedBounds";

describe("validateOrderedBounds", () => {
  test("admits ordered, equal, partial and missing bounds", () => {
    validateOrderedBounds([0, 1], [1, 1], "k");
    validateOrderedBounds([5, null], [null, 0], "k");
    validateOrderedBounds([3], [4, 9], "k");
    validateOrderedBounds(null, [0], "k");
  });

  test("refuses a minimum above its maximum, naming the slot", () => {
    assert.throws(() => validateOrderedBounds([0, 2], [1, 1], "k"), /"k" min\[1\] must be <= max\[1\], but was 2 > 1/);
  });
});
