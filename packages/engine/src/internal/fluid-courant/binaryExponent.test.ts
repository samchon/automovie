import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { binaryExponent } from "./binaryExponent";

test("floors log2 of normal and subnormal powers and fractions", () => {
  assert.equal(binaryExponent(1), 0);
  assert.equal(binaryExponent(8), 3);
  assert.equal(binaryExponent(12), 3);
  assert.equal(binaryExponent(0.75), -1);
  assert.equal(binaryExponent(2 ** -1074), -1074);
});

test("caps the largest finite double at 1023", () => {
  // log2(Number.MAX_VALUE) rounds to 1024.
  assert.equal(binaryExponent(Number.MAX_VALUE), 1023);
  assert.equal(binaryExponent(2 ** 1023), 1023);
});
