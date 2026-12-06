import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { binaryExponent } from "./binaryExponent";

describe("binaryExponent", () => {
  test("takes the floor of log₂ so the significand lies in [1, 2)", () => {
    for (const [magnitude, exponent] of [[1, 0], [3, 1], [0.75, -1], [1024, 10], [Number.MIN_VALUE, -1074]] as const) {
      assert.equal(binaryExponent(magnitude), exponent, `${magnitude}`);
      const significand: number = magnitude / 2 ** exponent;
      assert.ok(significand >= 1 && significand < 2, `${magnitude}`);
    }
  });

  test("caps the exponent so its power of two stays finite", () => {
    assert.equal(binaryExponent(Number.MAX_VALUE), 1023);
    assert.ok(Number.isFinite(2 ** binaryExponent(Number.MAX_VALUE)));
  });
});
