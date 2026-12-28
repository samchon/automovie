import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import { pullsOfMiss } from "./pullsOfMiss";

const rowOf = (weight: number, ...change: readonly number[]): IPoseRow => ({
  statement: -1, pair: -1, part: null, limit: null, value: 0, unit: "m", tolerance: 1, weight,
  lower: 0, upper: 0, change: Float64Array.from(change), along: null, rate: 0, drift: 0,
});

test("the stronger rows at a bound balance what a rank goes on missing, and a range that ends takes its own part", (): void => {
  const freedoms: readonly IPoseProblem.IFreedom[] = [0, 1, 2].map(() => ({
    body: 0, kind: "turn", axis: -1, coordinate: 0, scale: 1, width: 1, step: 1, cost: 1, comfort: null, habit: true,
  }));
  const [first, second, slack] = [rowOf(1, 2, 0, 0), rowOf(1, 1, 4, 0), rowOf(1, 1, 1, 1)];
  const wish: IPoseRow = rowOf(3, 1, 2, 5);
  const pulls = pullsOfMiss({ freedoms }, {
    rows: [[first, slack], [second], [wish]],
    ease: { weights: Float64Array.of(1, 7, 2), offsets: new Float64Array(3), bends: new Float64Array(3), cost: 0 },
    box: { least: new Float64Array(3).fill(-Infinity), most: Float64Array.of(Infinity, Infinity, 0.5), limits: [null, null, null], lines: [], dents: [] },
  }, {
    // The third unknown stands at the end of its range, and the third row of the program at none of its bounds.
    step: Float64Array.of(0, 0, 0.5),
    missed: [new Float64Array(3), new Float64Array(2), new Float64Array(1), Float64Array.of(-2)],
    active: [Int32Array.of(2), Int32Array.of(0), Int32Array.of(0), Int32Array.of(0)],
  }, 2);
  // The wish pulls by its weight times its miss, -6 each. The second row takes the second unknown whole, the first one what is left of the first.
  assert.deepEqual([...pulls.keys()], [wish, first, second]);
  for (const [row, wanted] of [[wish, -6], [second, 3], [first, 1.5]] as const)
    assert.ok(Math.abs(pulls.get(row)! - wanted) <= 1e-12, `${pulls.get(row)} for ${wanted}`);

  // Positive control & early-exit guard: zero miss or no stronger active rows skips balancing.
  let weightReads: number = 0;
  const watchedEase = {
    get weights() {
      ++weightReads;
      return Float64Array.of(1, 7, 2);
    },
    offsets: new Float64Array(3),
    bends: new Float64Array(3),
    cost: 0,
  };
  const emptyPulls = pullsOfMiss({ freedoms }, {
    rows: [[first], [wish]],
    ease: watchedEase,
    box: { least: new Float64Array(3).fill(-Infinity), most: new Float64Array(3).fill(Infinity), limits: [null, null, null], lines: [], dents: [] },
  }, {
    step: new Float64Array(3),
    missed: [new Float64Array(3), new Float64Array(1), Float64Array.of(0)],
    active: [new Int32Array(0), Int32Array.of(0), Int32Array.of(0)],
  }, 1);
  assert.equal(emptyPulls.size, 0);
  assert.equal(weightReads, 1, "destructured once, no balancing performed on zero miss");
});
