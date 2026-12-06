import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { horner } from "./horner";

describe("horner", () => {
  test("evaluates ascending coefficients", () => {
    // 1 + 2x + 3x^2 at 2.
    assert.equal(horner([1, 2, 3], 2, 2), 17);
  });

  test("ignores coefficients above the given degree", () => {
    assert.equal(horner([1, 2, 3], 1, 2), 5);
  });
});
