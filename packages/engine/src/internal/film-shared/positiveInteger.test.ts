import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { positiveInteger } from "./positiveInteger";

describe("positiveInteger", (): void => {
  test("admits positive safe integers up to the safe limit", (): void => {
    assert.equal(positiveInteger(1), true);
    assert.equal(positiveInteger(Number.MAX_SAFE_INTEGER), true);
  });

  test("refuses zero, negatives, fractions, unsafe values and non-numbers", (): void => {
    for (const value of [0, -0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, NaN, Infinity, "1", null])
      assert.equal(positiveInteger(value), false, String(value));
  });
});
