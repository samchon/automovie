import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { compareMotionKeyFractions } from "./compareMotionKeyFractions";

describe("compareMotionKeyFractions", () => {
  test("orders fractions by cross multiplication", () => {
    const third = { numerator: 1n, denominator: 3n };
    const half = { numerator: 1n, denominator: 2n };
    assert.equal(compareMotionKeyFractions(third, half), -1);
    assert.equal(compareMotionKeyFractions(half, third), 1);
    assert.equal(
      compareMotionKeyFractions(half, { numerator: 2n, denominator: 4n }),
      0,
    );
  });

  test("orders fractions over a shared denominator by numerator", () => {
    assert.equal(
      compareMotionKeyFractions(
        { numerator: -1n, denominator: 5n },
        { numerator: 2n, denominator: 5n },
      ),
      -1,
    );
  });
});
