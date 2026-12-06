import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addCompensatedProduct } from "./addCompensatedProduct";

describe("addCompensatedProduct", () => {
  test("keeps the exact remainder of a cancelling binomial", () => {
    // (1 + 2^-27)(1 - 2^-27) - 1 = -2^-54, below half an ulp of 1.
    assert.equal(total([[1 + 2 ** -27, 1 - 2 ** -27], [-1, 1]]), -(2 ** -54));
  });

  test("transfers extreme exponents and keeps a subnormal product", () => {
    assert.equal(total([[2 ** 1000, 2 ** -1000]]), 1);
    assert.equal(total([[Number.MIN_VALUE, 1]]), Number.MIN_VALUE);
  });

  test("accumulates into the pair at its own index", () => {
    const sum: Float64Array = new Float64Array(4);
    addCompensatedProduct(sum, 1, 3, 5);
    assert.deepEqual([...sum], [0, 0, 15, 0]);
  });
});

/** The twofold sum of the products, read as high plus low. */
function total(pairs: readonly (readonly [number, number])[]): number {
  const sum: Float64Array = new Float64Array(2);
  for (const [a, b] of pairs) addCompensatedProduct(sum, 0, a, b);
  return sum[0]! + sum[1]!;
}
