import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { apply } from "./apply";

describe("apply", () => {
  test("multiplies a row-major matrix by a column vector", () => {
    assert.deepStrictEqual(apply([1, 2, 3, 0, 1, 4, 5, 6, 0], [1, 1, 1]), [6, 5, 11]);
  });

  test("refuses an incomplete operand and an unrepresentable product", () => {
    assert.throws(() => apply([1, 0, 0], [1, 1, 1]), /complete matrix/);
    assert.throws(
      () => apply([1e308, 1e308, 0, 0, 1, 0, 0, 0, 1], [1, 1, 0]),
      /not representable/,
    );
  });
});
