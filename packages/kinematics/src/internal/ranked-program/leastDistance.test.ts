import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { leastDistance } from "./leastDistance";
import { loadStructuredRanks } from "./loadStructuredRanks";

describe("leastDistance in-place boundsScratch reuse guard", (): void => {
  test("solves LDL in-place on boundsScratch slice through active-set growth and matches analytic optimum", (): void => {
    const state = loadStructuredRanks(
      {
        size: 2,
        weights: Float64Array.of(1, 2),
        ranks: [
          {
            kind: "dense",
            // x <= 0.5, x + y = 3 -> minimize x^2 + 2*y^2 subject to x <= 0.5, x + y = 3
            // Analytic optimum: x = 0.5, y = 2.5 (active constraint x <= 0.5 and x + y = 3).
            matrix: Float64Array.of(1, 0, 1, 1),
            lower: Float64Array.of(-Infinity, 3),
            upper: Float64Array.of(0.5, 3),
            weights: null,
          },
        ],
        rounds: 32,
      },
      true,
    );
    // Fill the scratch with a bound far from every row, so a stale entry that is read moves the optimum.
    state.boundsScratch.fill(1e6);

    let solveCalls: number = 0;
    const origSolve = state.factor.solve.bind(state.factor);
    state.factor.solve = (rhs, out) => {
      ++solveCalls;
      assert.strictEqual(rhs, out, "leastDistance must call factor.solve in-place (rhs === out)");
      assert.strictEqual(
        rhs.buffer,
        state.boundsScratch.buffer,
        "leastDistance must alias state.boundsScratch without allocating per iteration",
      );
      return origSolve(rhs, out);
    };

    const status = leastDistance(state, 2);
    assert.equal(status, "met");
    assert.ok(solveCalls >= 2, `expected active-set iterations, got ${solveCalls}`);
    // Convert weighted vector back to original coordinates x_i = vector_i / sqrt(w_i).
    const x: number = state.vector[0]! * state.invSqrtWeights[0]!;
    const y: number = state.vector[1]! * state.invSqrtWeights[1]!;
    assert.ok(Math.abs(x - 0.5) <= 1e-6, `expected x=0.5, got ${x}`);
    assert.ok(Math.abs(y - 2.5) <= 1e-6, `expected y=2.5, got ${y}`);
  });
});
