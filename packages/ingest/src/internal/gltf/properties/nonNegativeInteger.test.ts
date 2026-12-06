import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nonNegativeInteger } from "./nonNegativeInteger";

describe("nonNegativeInteger", (): void => {
  test("admits byte offset zero through the largest safe integer", (): void => {
    for (const value of [0, 1, Number.MAX_SAFE_INTEGER])
      assert.doesNotThrow(() => nonNegativeInteger(value, "offset"));
  });

  test("refuses negative, fractional, unsafe and non-number values by path", (): void => {
    for (const value of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1, Number.POSITIVE_INFINITY, Number.NaN, "1", undefined])
      assert.throws(() => nonNegativeInteger(value, "offset"), {
        message: "offset must be a non-negative safe integer.",
      });
  });
});
