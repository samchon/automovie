import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { gcd } from "./gcd";

describe("gcd", () => {
  test("finds the common divisor of general integers by Euclid's rule", () => {
    assert.equal(gcd(84n, 36n), 12n);
    assert.equal(gcd(17n, 5n), 1n);
  });

  test("uses magnitudes", () => {
    assert.equal(gcd(-84n, 36n), 12n);
    assert.equal(gcd(84n, -36n), 12n);
  });

  test("reads the power of two shared with a power-of-two operand", () => {
    assert.equal(gcd(24n, 64n), 8n);
    assert.equal(gcd(64n, 24n), 8n);
    assert.equal(gcd(48n, 4n), 4n);
  });

  test("returns the other magnitude for a zero operand", () => {
    assert.equal(gcd(0n, 9n), 9n);
    assert.equal(gcd(9n, 0n), 9n);
  });
});
