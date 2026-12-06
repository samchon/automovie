import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { binary64SumProductsSign } from "./binary64SumProductsSign";

describe("binary64SumProductsSign", () => {
  test("sees a term that rounding absorbs", () => {
    // 1e16 + 1 - 1e16 rounds to 0 in binary64, but the exact sum is 1.
    assert.equal(1e16 + 1 - 1e16, 0);
    assert.equal(binary64SumProductsSign([[1e16], [1], [-1e16]]), 1);
    assert.equal(binary64SumProductsSign([[-1e16], [-1], [1e16]]), -1);
  });

  test("decides the exact sign of 0.1 × 3 - 0.3", () => {
    // The double 0.1 exceeds 1/10 by 5.55e-18, so 0.1 × 3 exceeds 3/10 by
    // 1.67e-17 while the double 0.3 lies 1.11e-17 below it.
    assert.equal(binary64SumProductsSign([[0.1, 3], [-0.3]]), 1);
  });

  test("reads an empty term as one and an empty sum as zero", () => {
    assert.equal(binary64SumProductsSign([[], [-1]]), 0);
    assert.equal(binary64SumProductsSign([]), 0);
    assert.equal(binary64SumProductsSign([[0, 5], [-0]]), 0);
  });

  test("keeps products far below the smallest subnormal", () => {
    assert.equal(binary64SumProductsSign([[Number.MIN_VALUE, Number.MIN_VALUE]]), 1);
  });
});
