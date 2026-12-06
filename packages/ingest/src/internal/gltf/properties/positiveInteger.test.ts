import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { positiveInteger } from "./positiveInteger";

describe("positiveInteger", (): void => {
  test("admits counts from one through the largest safe integer", (): void => {
    for (const value of [1, Number.MAX_SAFE_INTEGER])
      assert.doesNotThrow(() => positiveInteger(value, "count"));
  });

  test("refuses zero, negative, fractional, unsafe and non-number values by path", (): void => {
    for (const value of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, Number.NaN, "1", undefined])
      assert.throws(() => positiveInteger(value, "count"), { message: "count must be a positive safe integer." });
  });
});
