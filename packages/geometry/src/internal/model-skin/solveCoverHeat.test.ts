import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solveCoverHeat } from "./solveCoverHeat";

describe("solveCoverHeat", (): void => {
  test("two corners share heat by the closed form, however thin the triangle between them", (): void => {
    // (k + 1) x - k y = 1 and (k + 1) y - k x = 0 give x = (k + 1) / (2 k + 1) and y = k / (2 k + 1).
    for (const k of [0, 1, 1e3, 1e7]) {
      const [first, second] = solveCoverHeat(
        Float64Array.of(k + 1, k + 1),
        k ? [{ row: 0, column: 1, value: -k }] : [],
        [Float64Array.of(1, 0), Float64Array.of(0, 1)],
      );
      // The least eigenvalue is 1, so an answer errs by at most what its rows may miss, in both of them.
      const near: number = 2 * (1.1e-12 + 4 * Number.EPSILON * (2 * k + 2));
      const [x, y]: [number, number] = [(k + 1) / (2 * k + 1), k / (2 * k + 1)];
      for (const [value, expected] of [[first![0]!, x], [first![1]!, y], [second![0]!, y], [second![1]!, x]] as const)
        assert.ok(Math.abs(value - expected) <= near, `${value} instead of ${expected} at ${k}`);
    }
  });
});
