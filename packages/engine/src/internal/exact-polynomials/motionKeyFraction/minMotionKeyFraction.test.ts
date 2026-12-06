import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { minMotionKeyFraction } from "./minMotionKeyFraction";

describe("minMotionKeyFraction", () => {
  test("returns the smaller fraction and the first on a tie", () => {
    const third = { numerator: 1n, denominator: 3n };
    const half = { numerator: 1n, denominator: 2n };
    const twoQuarters = { numerator: 2n, denominator: 4n };
    assert.equal(minMotionKeyFraction(half, third), third);
    assert.equal(minMotionKeyFraction(half, twoQuarters), half);
  });
});
