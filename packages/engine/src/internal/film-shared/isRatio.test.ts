import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isRatio } from "./isRatio";

describe("isRatio", (): void => {
  test("admits a pair of positive safe integers, unreduced terms included", (): void => {
    assert.equal(isRatio([1, 24]), true);
    assert.equal(isRatio([30000, 1001]), true);
    assert.equal(isRatio([2, 48]), true);
  });

  test("refuses a wrong arity, a non-positive or fractional term and text", (): void => {
    for (const value of [[1], [1, 2, 3], [0, 1], [1, -2], [1.5, 2], [2 ** 53, 1], [1, "2"], "1/2", null])
      assert.equal(isRatio(value), false, JSON.stringify(value));
  });
});
