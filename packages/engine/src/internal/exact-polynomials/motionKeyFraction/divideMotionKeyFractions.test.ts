import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { divideMotionKeyFractions } from "./divideMotionKeyFractions";

describe("divideMotionKeyFractions", () => {
  test("divides into lowest terms with a positive denominator", () => {
    // (1/2) / (-3/4) = -2/3.
    assert.deepEqual(
      divideMotionKeyFractions(
        { numerator: 1n, denominator: 2n },
        { numerator: -3n, denominator: 4n },
      ),
      { numerator: -2n, denominator: 3n },
    );
  });

  test("returns the dividend's sign over zero for a zero divisor", () => {
    const zero = { numerator: 0n, denominator: 1n };
    assert.deepEqual(
      divideMotionKeyFractions({ numerator: -5n, denominator: 3n }, zero),
      { numerator: -1n, denominator: 0n },
    );
    assert.deepEqual(divideMotionKeyFractions(zero, zero), zero);
  });
});
