import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inverse } from "./inverse";

describe("inverse", () => {
  test("divides the adjugate by the determinant", () => {
    // det [[4, 7], [2, 6]] = 10, adjugate [[6, -7], [-2, 4]].
    const found = inverse([[4, 7], [2, 6]]).flat();
    [0.6, -0.7, -0.2, 0.4].forEach((value: number, at: number): void =>
      assert.ok(Math.abs(found[at]! - value) <= 1e-12, `entry ${at}: ${found[at]}`),
    );
  });
});
