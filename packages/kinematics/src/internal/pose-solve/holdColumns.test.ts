import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPoseRow } from "./IPoseRow";
import { holdColumns } from "./holdColumns";

function row(along: IPoseRow["along"]): IPoseRow {
  return { value: -0.05, lower: 1, upper: Infinity, change: Float64Array.of(1, 2, 3), along } as unknown as IPoseRow;
}

describe("A row that some unknowns may not answer", (): void => {
  test("has no slope in them, also along a step, and keeps its value and bounds", (): void => {
    const own = row(() => Float64Array.of(4, 5, 6));
    const held = holdColumns(own, [0, 2]);
    assert.deepEqual(held.change, Float64Array.of(0, 2, 0));
    assert.deepEqual(held.along!(new Float64Array(3)), Float64Array.of(0, 5, 0));
    assert.deepEqual([held.value, held.lower, held.upper], [own.value, own.lower, own.upper]);
    // The row that came in still tells its slopes.
    assert.deepEqual(own.change, Float64Array.of(1, 2, 3));
  });

  test("stays without a slope along a step where it had none", (): void => {
    assert.equal(holdColumns(row(null), [1]).along, null);
    assert.equal(holdColumns(row(() => null), [1]).along!(new Float64Array(3)), null);
  });

  test("is the same row where nothing is held", (): void => {
    const own = row(null);
    assert.equal(holdColumns(own, []), own);
  });
});
