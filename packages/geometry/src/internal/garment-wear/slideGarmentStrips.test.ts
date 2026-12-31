import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { slideGarmentStrips } from "./slideGarmentStrips";

describe("slideGarmentStrips", () => {
  test("solves connected components directly with zero mean and reads each pair once", () => {
    // Component A: 4-strip cycle {0, 1, 2, 3} with inconsistent gaps (least-squares fit).
    // Component B: 2-strip pair {4, 5} with two parallel edges of gaps 0.2 and 0.6 (mean 0.4 -> +0.2, -0.2).
    // Component C: isolated strip {6} -> 0.
    const rawPairs: { a: number; b: number; gap: number }[] = [
      { a: 0, b: 1, gap: 0.3 },
      { a: 1, b: 2, gap: -0.1 },
      { a: 2, b: 3, gap: 0.2 },
      { a: 3, b: 0, gap: 0.4 },
      { a: 4, b: 5, gap: 0.2 },
      { a: 4, b: 5, gap: 0.6 },
    ];
    let pairReads: number = 0;
    const watchedPairs: readonly { a: number; b: number; gap: number }[] = new Proxy(
      rawPairs,
      {
        get(
          target: { a: number; b: number; gap: number }[],
          prop: string | symbol,
        ): unknown {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++pairReads;
          return Reflect.get(target, prop, target);
        },
      },
    );

    const moves: Float64Array = slideGarmentStrips(7, watchedPairs);
    // Reads each pair once instead of 64 Gauss-Seidel sweeps over all edges.
    assert.equal(pairReads, rawPairs.length);

    // Component B closed form.
    assert.ok(Math.abs(moves[4]! - 0.2) < 1e-12);
    assert.ok(Math.abs(moves[5]! + 0.2) < 1e-12);
    // Component C isolated.
    assert.equal(moves[6], 0);

    // Component A: zero mean and exact normal equations L * m = rhs.
    const sumA: number = moves[0]! + moves[1]! + moves[2]! + moves[3]!;
    assert.ok(Math.abs(sumA) < 1e-12, `sumA=${sumA}`);
    // Normal equation at each node i of the 4-cycle: 2*m_i - m_{i-1} - m_{i+1} = rhs_i.
    const rhsA: readonly number[] = [0.3 - 0.4, -0.1 - 0.3, 0.2 + 0.1, 0.4 - 0.2];
    for (let i: number = 0; i < 4; ++i) {
      const residual: number =
        2 * moves[i]! - moves[(i + 3) % 4]! - moves[(i + 1) % 4]! - rhsA[i]!;
      assert.ok(Math.abs(residual) < 1e-12, `node ${i}: residual=${residual}`);
    }
  });
});
