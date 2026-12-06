import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { maxMotionKeyFraction } from "./maxMotionKeyFraction";

describe("maxMotionKeyFraction", () => {
  test("returns the larger fraction and the first on a tie", () => {
    const third = { numerator: 1n, denominator: 3n };
    const half = { numerator: 1n, denominator: 2n };
    const twoQuarters = { numerator: 2n, denominator: 4n };
    assert.equal(maxMotionKeyFraction(third, half), half);
    assert.equal(maxMotionKeyFraction(half, twoQuarters), half);
  });
});
