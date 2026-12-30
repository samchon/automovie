import assert from "node:assert/strict";
import { test } from "vitest";

import { findFalls } from "./findFalls";

for (const size of [8, 16]) {
  test(`a single bending coordinate among ${size} follows its supports and leaves unrelated joints alone`, () => {
    const matrix = Array.from({ length: size }, () => new Float64Array(size));
    matrix[0]![0] = -2;
    const row = (...values: number[]): Float64Array => {
      const result = new Float64Array(size);
      result.set(values);
      return result;
    };
    const prefers = [row(1)];
    const shares = row(1, 1, 1);
    const first = findFalls([shares], matrix, prefers, 1e-9, () => true);
    assert.ok(first.preferred);
    assert.equal(first.others.length, 0);
    assert.ok(Math.abs(first.preferred[0]! - 1) < 1e-12);
    for (const joint of [1, 2])
      assert.ok(Math.abs(first.preferred[joint]! + 0.5) < 1e-12);
    assert.ok(first.preferred.subarray(3).every((value) => value === 0));

    // Together these two rows fix the only coordinate with curvature.
    const blocked = findFalls([shares, row(1, -1, -1)], matrix, prefers, 1e-9, () => true);
    assert.deepEqual(blocked, { preferred: null, others: [] });
  });
}
