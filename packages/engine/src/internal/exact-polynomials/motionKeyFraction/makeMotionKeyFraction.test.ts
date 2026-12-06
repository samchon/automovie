import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction } from "./makeMotionKeyFraction";

describe("makeMotionKeyFraction", () => {
  test("reduces and moves the sign to the numerator", () => {
    assert.deepEqual(makeMotionKeyFraction(6n, -4n), {
      numerator: -3n,
      denominator: 2n,
    });
    assert.deepEqual(makeMotionKeyFraction(-6n, -4n), {
      numerator: 3n,
      denominator: 2n,
    });
  });

  test("defaults to an integer and normalizes zero", () => {
    assert.deepEqual(makeMotionKeyFraction(5n), { numerator: 5n, denominator: 1n });
    assert.deepEqual(makeMotionKeyFraction(0n, 7n), {
      numerator: 0n,
      denominator: 1n,
    });
  });
});
