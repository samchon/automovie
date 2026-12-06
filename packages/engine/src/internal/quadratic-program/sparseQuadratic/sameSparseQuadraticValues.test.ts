import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sameSparseQuadraticValues } from "./sameSparseQuadraticValues";

describe("sameSparseQuadraticValues", () => {
  test("accepts equal values", () => {
    assert.equal(sameSparseQuadraticValues(Float64Array.of(1, 2), [1, 2]), true);
    assert.equal(sameSparseQuadraticValues(Float64Array.of(Number.NaN), [Number.NaN]), true);
  });

  test("refuses a changed value or zero sign", () => {
    assert.equal(sameSparseQuadraticValues(Float64Array.of(1, 2), [1, 3]), false);
    assert.equal(sameSparseQuadraticValues(Float64Array.of(0), [-0]), false);
  });
});
