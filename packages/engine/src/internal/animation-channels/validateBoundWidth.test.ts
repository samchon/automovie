import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateBoundWidth } from "./validateBoundWidth";

describe("validateBoundWidth", () => {
  test("admits no bounds, bounds within the width, and null slots past it", () => {
    validateBoundWidth(null, "k", "min", 1);
    validateBoundWidth([0, 1, 2], "k", "max", 3);
    validateBoundWidth([0, null, null], "k", "min", 1);
  });

  test("refuses a bound past the value width, naming its side and slot", () => {
    assert.throws(() => validateBoundWidth([0, 5], "k", "max", 1), /"k" max\[1\] is outside value width 1, but was 5/);
  });
});
