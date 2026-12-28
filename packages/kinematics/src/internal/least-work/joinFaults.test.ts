import assert from "node:assert/strict";
import { test } from "vitest";

import { watchHost } from "../test/watchHost";
import type { IFault } from "./IFault";
import { joinFaults } from "./joinFaults";

test("fixed endpoint acceleration preserves signed neighbours and unresolved clock brackets", () => {
  const fault = (start: number, end: number, value: number): IFault => ({
    interval: { start, end }, worst: start, remains: { value, unit: "m" }, weight: Math.abs(value),
    cells: { first: 0, weights: Float64Array.of(Math.abs(value)) },
  });
  for (const sign of [-1, 1]) {
    const first = fault(0, 1, sign);
    const next = fault(1, 2, -2 * sign);
    assert.deepEqual(joinFaults([first, next]), [first, next]);
    const more = fault(1, 2, 2 * sign);
    assert.deepEqual(joinFaults([first, more]), [{ ...more, interval: { start: 0, end: 2 } }]);
    assert.deepEqual(joinFaults([first, more], new Set([1])), [first, more]);
    const origin = 9007199254740992;
    const rows = [1, -2, 3, -4].map((scale) => fault(origin, origin + 2, scale * sign));
    assert.deepEqual(joinFaults(rows), rows);
    const unresolved: IFault = {
      ...rows[0]!, worst: null,
      local: {
        start: origin, duration: 2, side: "most", signs: [-1, -1, -1],
        crossings: [{ start: 0.5, end: 0.5, count: 1, after: 1 }, { start: 1.5, end: 1.5, count: 1, after: -1 }],
      },
    };
    const mixed = [rows[0]!, unresolved, unresolved, rows[0]!];
    assert.deepEqual(joinFaults(mixed), mixed);
  }
});

test("merges a long consecutive run of faults in linear cell operations instead of quadratic joinCells copies", (): void => {
  const count: number = 64;
  const faults: readonly IFault[] = Array.from({ length: count }, (_, i): IFault => ({
    interval: { start: i, end: i + 1 },
    worst: i + 0.5,
    remains: { value: 2 + i * 0.01, unit: "m" },
    weight: 2 + i * 0.01,
    cells: { first: i, weights: Float64Array.of(2 + i * 0.01) },
  }));
  const { value: merged, calls } = watchHost(Math, "max", () => joinFaults(faults));
  assert.equal(merged.length, 1);
  assert.deepEqual(merged[0]!.interval, { start: 0, end: count });
  assert.equal(merged[0]!.cells.first, 0);
  assert.equal(merged[0]!.cells.weights.length, count);
  for (let i: number = 0; i < count; ++i)
    assert.equal(merged[0]!.cells.weights[i], 2 + i * 0.01);
  // Linear run merge makes <= 300 Math.max calls; pairwise joinCells makes > 2000.
  assert.ok(calls.length <= 300, `expected <= 300 Math.max calls for ${count}-fault run, got ${calls.length}`);
});
