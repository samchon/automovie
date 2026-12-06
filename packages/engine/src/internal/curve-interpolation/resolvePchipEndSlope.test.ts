import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolvePchipEndSlope } from "./resolvePchipEndSlope";

describe("resolvePchipEndSlope", () => {
  // d = ((2 h0 + h1) m0 - h0 m1) / (h0 + h1), the one-sided three-point slope.

  test("keeps the three-point slope when it follows the first secant", () => {
    assert.equal(resolvePchipEndSlope(1, 1, 1, 2), 0.5);
  });

  test("zeroes a slope against the first secant", () => {
    // (3 - 4) / 2 = -1/2 opposes m0 = 1.
    assert.equal(resolvePchipEndSlope(1, 1, 1, 4), 0);
  });

  test("clips to three times the first secant across a sign change", () => {
    // (3 + 5) / 2 = 4 exceeds 3 |m0|.
    assert.equal(resolvePchipEndSlope(1, 1, 1, -5), 3);
    // (3 + 1) / 2 = 2 stays within it.
    assert.equal(resolvePchipEndSlope(1, 1, 1, -1), 2);
  });
});
