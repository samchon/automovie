import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import { holdMissed } from "./holdMissed";

const freedoms: readonly IPoseProblem.IFreedom[] = [0, 1].map((coordinate) => ({
  body: 0, kind: "slide", axis: -1, coordinate, scale: 1, width: 1, step: 0.5, cost: 1, comfort: null, habit: true,
}));

function rowOf(lower: number, upper: number, change: readonly number[]): IPoseRow {
  return {
    statement: 0, part: null, pair: -1, value: 0, lower, upper, tolerance: 1, unit: "m",
    rate: 0, drift: 0, weight: 1, change: Float64Array.from(change), along: null, limit: null,
  };
}

/** The first slide stands at the upper bound of the stronger row, and the second at the end of its range. */
function hold(wish: IPoseRow, phase: number = 1) {
  const rows: readonly (readonly IPoseRow[])[] = [[rowOf(-1, 0, [1, 0])], [wish], [rowOf(5, 6, [-1, -1])]];
  return holdMissed({ freedoms, ranks: [1, phase, 1].map((one, rank) => ({ phase: one, rank })) }, {
    rows,
    misses: rows.map(([row]) => {
      const most: number = Math.max(0, row!.lower, -row!.upper);
      return { most, sum: most * most };
    }).map((miss, rank) => (rank === 2 && phase === 3 ? { most: 0, sum: 0 } : miss)),
    ease: { cost: 0, weights: Float64Array.of(1, 1), bends: Float64Array.of(1, 1), offsets: Float64Array.of(0, 0) },
    box: { least: Float64Array.of(-1, -1), most: Float64Array.of(1, 0), limits: Array(4).fill(null), lines: [], dents: [] },
  });
}

test("a missed wish presses the stronger bound and the range that it drives against", () => {
  const held = hold(rowOf(2, 3, [1, 1]))!;
  // The weaker third wish pulls the other way and has no say.
  assert.deepEqual(held.rows.map(({ side, presses, load }) => [side, presses, load]), [[1, true, -2]]);
  assert.deepEqual([...held.pressed], [0, 1]);
});

test("a missed wish leaves the bounds that it draws away from", () => {
  const held = hold(rowOf(-3, -2, [1, 1]))!;
  assert.deepEqual(held.rows.map(({ presses, load }) => [presses, load]), [[false, 0]]);
  assert.deepEqual([...held.pressed], [0, 0]);
});

test("only a stated wish pulls, not the free turn of a chain", () => {
  assert.equal(hold(rowOf(2, 3, [1, 1]), 3), null);
});
