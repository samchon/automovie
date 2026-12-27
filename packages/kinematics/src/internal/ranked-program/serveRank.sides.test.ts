import assert from "node:assert/strict";
import { test } from "vitest";

import { solveStructuredRanks } from "./solveStructuredRanks";

for (const size of [1, 2]) {
  test(`the second question keeps or releases each of ${size} active sides`, () => {
    const run = (sign: number, sides?: Int8Array) => solveStructuredRanks({
      size,
      weights: new Float64Array(size).fill(1),
      rounds: 200,
      ranks: [{
        kind: "room", lines: [],
        lower: new Float64Array(size).fill(-5), upper: new Float64Array(size).fill(5),
      }, {
        kind: "rows",
        rows: Array.from({ length: size }, (_, i) =>
          Float64Array.from({ length: size }, (_, j) => i === j ? 1 : 0)),
        lower: Float64Array.from({ length: size }, (_, i) => (i === 0 ? sign : -sign) - 0.5),
        upper: Float64Array.from({ length: size }, (_, i) => (i === 0 ? sign : -sign) + 0.5),
        weights: null,
        ...(sides === undefined ? {} : { sides }),
      }],
    });
    const held = Int8Array.from({ length: size }, (_, i) => i === 0 ? -1 : 1);
    const cold = run(1);
    const warm = run(1, held);
    assert.equal(cold.stopped, "settled");
    assert.equal(cold.rounds, size);
    // Both enter size rows. The second avoids size rounds of pricing.
    assert.deepEqual(warm, { ...cold, rounds: 0 });
    const reversed = run(-1);
    const released = run(-1, held);
    assert.deepEqual(released, { ...reversed, rounds: 2 * size });
    assert.ok(Math.abs(released.step[0]! + 0.5) < 1e-8);
  });
}
