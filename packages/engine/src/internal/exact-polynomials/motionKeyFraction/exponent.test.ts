import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { exponent } from "./exponent";

describe("exponent", () => {
  test("floors the base-2 logarithm of integers", () => {
    assert.equal(exponent({ numerator: 1n, denominator: 1n }), 0);
    assert.equal(exponent({ numerator: 7n, denominator: 1n }), 2);
    assert.equal(exponent({ numerator: 8n, denominator: 1n }), 3);
  });

  test("floors the base-2 logarithm of proper fractions", () => {
    // log2(3/2) = 0.58, log2(1/3) = -1.58, log2(1/4) = -2.
    assert.equal(exponent({ numerator: 3n, denominator: 2n }), 0);
    assert.equal(exponent({ numerator: 1n, denominator: 3n }), -2);
    assert.equal(exponent({ numerator: 1n, denominator: 4n }), -2);
  });
});
