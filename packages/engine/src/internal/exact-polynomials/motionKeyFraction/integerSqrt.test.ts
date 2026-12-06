import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { integerSqrt } from "./integerSqrt";

describe("integerSqrt", () => {
  test("floors the square root of small integers", () => {
    assert.equal(integerSqrt(0n), 0n);
    assert.equal(integerSqrt(1n), 1n);
    assert.equal(integerSqrt(15n), 3n);
    assert.equal(integerSqrt(16n), 4n);
    assert.equal(integerSqrt(17n), 4n);
  });

  test("floors the square root beyond binary64 precision", () => {
    const root: bigint = 10n ** 20n + 7n;
    assert.equal(integerSqrt(root * root), root);
    assert.equal(integerSqrt(root * root - 1n), root - 1n);
  });
});
