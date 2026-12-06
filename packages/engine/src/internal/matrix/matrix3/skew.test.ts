import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { apply } from "./apply";
import { skew } from "./skew";
import { transpose } from "./transpose";

describe("skew", () => {
  test("applies as the cross product with its operand", () => {
    // (1, 2, 3) × (4, 5, 6) = (−3, 6, −3).
    assert.deepStrictEqual(apply(skew([1, 2, 3]), [4, 5, 6]), [-3, 6, -3]);
  });

  test("is antisymmetric", () => {
    const matrix: number[] = skew([1, -2, 3]);
    assert.deepStrictEqual(
      transpose(matrix),
      matrix.map((value: number) => 0 - value),
    );
  });

  test("refuses an operand without three coordinates", () => {
    assert.throws(() => skew([1, 2]), /three-coordinate/);
  });
});
