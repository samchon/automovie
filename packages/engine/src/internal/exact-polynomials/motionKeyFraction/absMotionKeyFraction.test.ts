import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { absMotionKeyFraction } from "./absMotionKeyFraction";

describe("absMotionKeyFraction", () => {
  test("negates a negative fraction and keeps a nonnegative one", () => {
    assert.deepEqual(absMotionKeyFraction({ numerator: -3n, denominator: 4n }), {
      numerator: 3n,
      denominator: 4n,
    });
    const a = { numerator: 3n, denominator: 4n };
    assert.equal(absMotionKeyFraction(a), a);
  });
});
