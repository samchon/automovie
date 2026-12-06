import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { integerMotionKeyCoefficients } from "./integerMotionKeyCoefficients";

describe("integerMotionKeyCoefficients", () => {
  test("scales by the least common denominator", () => {
    // 1/2, -1/3 and 2 over the common denominator 6.
    assert.deepEqual(
      integerMotionKeyCoefficients([
        { numerator: 1n, denominator: 2n },
        { numerator: -1n, denominator: 3n },
        { numerator: 2n, denominator: 1n },
      ]),
      [3n, -2n, 12n],
    );
  });

  test("uses the least, not the product, of shared denominators", () => {
    assert.deepEqual(
      integerMotionKeyCoefficients([
        { numerator: 1n, denominator: 4n },
        { numerator: 1n, denominator: 6n },
      ]),
      [3n, 2n],
    );
  });
});
