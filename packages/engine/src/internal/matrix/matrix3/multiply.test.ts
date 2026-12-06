import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { multiply } from "./multiply";

// A unimodular matrix and its integer inverse.
const A: number[] = [1, 2, 3, 0, 1, 4, 5, 6, 0];
const A_INVERSE: number[] = [-24, 18, 5, 20, -15, -4, -5, 4, 1];
const IDENTITY: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];

describe("multiply", () => {
  test("multiplies row-major matrices, a matrix by its inverse to identity", () => {
    assert.deepStrictEqual(multiply(A, A_INVERSE), IDENTITY);
    assert.deepStrictEqual(multiply(A_INVERSE, A), IDENTITY);
  });

  test("refuses an incomplete matrix and an unrepresentable product", () => {
    assert.throws(() => multiply([1, 2, 3], A), /two complete row-major/);
    assert.throws(
      () => multiply([1e308, 0, 0, 0, 1, 0, 0, 0, 1], [10, 0, 0, 0, 1, 0, 0, 0, 1]),
      /not representable/,
    );
  });
});
