import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { solveBoundedDisplacement } from "./solveBoundedDisplacement";

describe("solveBoundedDisplacement", () => {
  const near = (actual: readonly number[], expected: readonly number[]) =>
    expected.forEach((value: number, index: number) =>
      assert.ok(Math.abs(actual[index]! - value) < 1e-6),
    );
  const reach = (lower: number) => ({
    row: { indices: [0, 1], weights: [1, 1], lower, upper: null },
    group: 0,
  });

  test("returns zero travel without a solve for a clear problem", () => {
    const result = solveBoundedDisplacement({
      mass: [1, 1],
      upper: [10, 10],
      constraints: [reach(0)],
      tolerance: 1e-9,
      maximumRounds: 3,
    });
    assert.deepEqual(result.travel, [0, 0]);
    assert.equal(result.violation, 0);
    assert.equal(result.rounds, 0);
    assert.equal(result.status, null);
  });

  test("splits travel inversely to mass", () => {
    // min (x^2 + 3 y^2) / 2 subject to x + y >= 4: x = 3 y, so (3, 1).
    const result = solveBoundedDisplacement({
      mass: [1, 3],
      upper: [10, 10],
      constraints: [reach(4)],
      tolerance: 1e-6,
      maximumRounds: 3,
    });
    near(result.travel, [3, 1]);
    assert.equal(result.rounds, 1);
    assert.ok(result.violation <= 1e-6);
  });

  test("stops travel at its upper bound", () => {
    // x is capped at 2, so y carries the remaining 2.
    const result = solveBoundedDisplacement({
      mass: [1, 3],
      upper: [2, 10],
      constraints: [reach(4)],
      tolerance: 1e-6,
      maximumRounds: 3,
    });
    near(result.travel, [2, 2]);
  });

  test("rejects nonpositive masses and budgets", () => {
    assert.throws(
      () =>
        solveBoundedDisplacement({
          mass: [0],
          upper: [1],
          constraints: [],
          tolerance: 1e-6,
          maximumRounds: 1,
        }),
      /positive masses/,
    );
    assert.throws(
      () =>
        solveBoundedDisplacement({
          mass: [1],
          upper: [1],
          constraints: [],
          tolerance: 1e-6,
          maximumRounds: 0,
        }),
      /round budget/,
    );
  });

  test("throws when the bounds cannot reach a row", () => {
    // x + y >= 30 is beyond the caps 10 + 10 (primal infeasible, status 2).
    assert.throws(
      () =>
        solveBoundedDisplacement({
          mass: [1, 1],
          upper: [10, 10],
          constraints: [reach(30)],
          tolerance: 1e-6,
          maximumRounds: 2,
        }),
      /solve failed: status 2/,
    );
  });
});
