import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { subtractMotionKeyFractions } from "./subtractMotionKeyFractions";

describe("subtractMotionKeyFractions", () => {
  test("subtracts into lowest terms", () => {
    // 1/2 - 1/3 = 1/6; 1/3 - 1/2 = -1/6.
    assert.deepEqual(
      subtractMotionKeyFractions(
        { numerator: 1n, denominator: 2n },
        { numerator: 1n, denominator: 3n },
      ),
      { numerator: 1n, denominator: 6n },
    );
    assert.deepEqual(
      subtractMotionKeyFractions(
        { numerator: 1n, denominator: 3n },
        { numerator: 1n, denominator: 2n },
      ),
      { numerator: -1n, denominator: 6n },
    );
  });
});
