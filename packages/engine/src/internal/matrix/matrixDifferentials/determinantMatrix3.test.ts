import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { determinantMatrix3 } from "./determinantMatrix3";

describe("determinantMatrix3", () => {
  test("returns a well-conditioned determinant from the filter", () => {
    assert.equal(determinantMatrix3([1, 2, 3, 0, 1, 4, 5, 6, 0]), 1);
  });

  test("resolves a cancelling determinant exactly", () => {
    // Rows (1, 1, 1), (1, 1 + e, 1), (1, 1, 1 + e) have determinant e².
    const e: number = 2 ** -52;
    assert.equal(determinantMatrix3([1, 1, 1, 1, 1 + e, 1, 1, 1, 1 + e]), 2 ** -104);
  });

  test("returns zero for a singular matrix", () => {
    assert.equal(determinantMatrix3([1, 2, 3, 2, 4, 6, 7, 8, 9]), 0);
  });

  test("refuses an incomplete matrix and an unrepresentable determinant", () => {
    assert.throws(() => determinantMatrix3([1, 2, 3]), /complete row-major/);
    assert.throws(
      () => determinantMatrix3([1e200, 0, 0, 0, 1e200, 0, 0, 0, 1e200]),
      /outside binary64 range/,
    );
  });
});
