import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { apply } from "./apply";
import { skew } from "./skew";

describe("skew", () => {
  test("multiplies a vector into the cross product", () => {
    // (1, 2, 3) x (2, -3, 4) = (2 * 4 - 3 * -3, 3 * 2 - 1 * 4, 1 * -3 - 2 * 2).
    assert.deepEqual(apply(skew([1, 2, 3]), [2, -3, 4]), [17, 2, -7]);
  });

  test("refuses an operand without three coordinates", () => {
    assert.throws(() => skew([1, 2]), /three-coordinate/);
  });
});
