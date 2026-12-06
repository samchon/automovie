import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { divide } from "./divide";

describe("divide", () => {
  test("divides exactly by a monic factor", () => {
    // (x^2 - 1) / (x - 1) = x + 1.
    assert.deepEqual(divide([-1n, 0n, 1n], [-1n, 1n]), {
      quotient: [1n, 1n],
      remainder: [],
    });
  });

  test("scales the dividend by the divisor's leading magnitude only", () => {
    // 2^2 x^2 = (1 - 2x)(-1 - 2x) + 1: the factor 4 is positive although
    // the divisor's leading coefficient is negative.
    assert.deepEqual(divide([0n, 0n, 1n], [1n, -2n]), {
      quotient: [-1n, -2n],
      remainder: [1n],
    });
  });

  test("returns the dividend as remainder when its degree is lower", () => {
    assert.deepEqual(divide([3n], [1n, 1n]), { quotient: [], remainder: [3n] });
  });
});
