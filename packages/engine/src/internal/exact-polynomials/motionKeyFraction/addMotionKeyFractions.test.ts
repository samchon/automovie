import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { addMotionKeyFractions } from "./addMotionKeyFractions";

describe("addMotionKeyFractions", () => {
  test("adds over different denominators into lowest terms", () => {
    // 1/6 + 1/10 = 8/30 = 4/15.
    assert.deepEqual(
      addMotionKeyFractions(
        { numerator: 1n, denominator: 6n },
        { numerator: 1n, denominator: 10n },
      ),
      { numerator: 4n, denominator: 15n },
    );
  });

  test("reduces a sum over a shared denominator", () => {
    // 1/4 + 1/4 = 1/2.
    assert.deepEqual(
      addMotionKeyFractions(
        { numerator: 1n, denominator: 4n },
        { numerator: 1n, denominator: 4n },
      ),
      { numerator: 1n, denominator: 2n },
    );
  });

  test("returns zero for opposite fractions and the other operand for zero", () => {
    assert.deepEqual(
      addMotionKeyFractions(
        { numerator: 1n, denominator: 3n },
        { numerator: -2n, denominator: 6n },
      ),
      { numerator: 0n, denominator: 1n },
    );
    const b = { numerator: 5n, denominator: 7n };
    assert.equal(addMotionKeyFractions({ numerator: 0n, denominator: 1n }, b), b);
  });
});
