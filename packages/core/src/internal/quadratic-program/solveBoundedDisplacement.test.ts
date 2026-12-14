import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSolveBoundedDisplacement } from "@automovie/interface";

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

  const BASE: IAutoMovieSolveBoundedDisplacement.IInput = { mass: [1, 1], upper: [3, 3], constraints: [], tolerance: 1e-7, maximumRounds: 40 };
  const row = (
    indices: number[],
    weights: number[],
    lower: number | null,
    upper: number | null = null,
    group: number = 0,
  ): IAutoMovieSolveBoundedDisplacement.IInput["constraints"][number] => ({ row: { indices, weights, lower, upper }, group });

  test("batches only the strongest row of each group per round", () => {
    // Slot 0 needs 1 and slot 1 needs 2; the weaker rows of each group never bind.
    const grouped = {
      ...BASE,
      constraints: [row([0], [1], 0.5), row([0], [1], 1), row([1], [1], 2), row([1], [1], 1)],
    };
    const result = solveBoundedDisplacement(grouped);
    near(result.travel, [1, 2]);
    assert.ok(result.violation <= 1e-7);
    assert.equal(result.rounds, 2);
    assert.throws(() => solveBoundedDisplacement({ ...grouped, maximumRounds: 1 }), /rounds 1/);
  });

  test("activates a coupled row once the first slot has moved", () => {
    // x >= 1 moves slot 0; then y - x >= 0 pulls slot 1 to 1, inside x <= 2.
    const active = solveBoundedDisplacement({
      ...BASE,
      constraints: [row([0], [1], 1), row([0, 1], [-1, 1], 0, null, 1), row([0], [1], null, 2, 2)],
    });
    near(active.travel, [1, 1]);
  });

  test("moves only the slot a tiny-weight row names and leaves the input untouched", () => {
    const input = { ...BASE, mass: [1, 4, 2], upper: [1, 1, 1], tolerance: 1e-13, constraints: [row([1], [1e-8], 1e-8)] };
    const initial = structuredClone(input);
    const narrow = solveBoundedDisplacement(input);
    assert.equal(narrow.travel[0], 0);
    assert.ok(Math.abs(narrow.travel[1]! - 1) <= 1e-7);
    assert.equal(narrow.travel[2], 0);
    assert.deepEqual(input, initial);
  });

  test("refuses malformed controls, unconverged rounds and an unsatisfied constant row, and admits an empty one", () => {
    for (const [patch, diagnostic] of [
      [{ tolerance: 0 }, /tolerance/],
      [{ upper: [1] }, /matching/],
      [{ upper: [-1, 1] }, /ordered/],
      [{ constraints: [row([2], [1], -1)] }, /indices/],
      [{ upper: [0, 0], tolerance: 1e-15, constraints: [row([0], [1], 1e-12)] }, /did not converge/],
      [{ constraints: [row([0], [0], 1)] }, /constant rows/],
    ] satisfies [Partial<IAutoMovieSolveBoundedDisplacement.IInput>, RegExp][])
      assert.throws(() => solveBoundedDisplacement({ ...BASE, ...patch }), diagnostic);
    assert.deepEqual(solveBoundedDisplacement({ ...BASE, constraints: [row([], [], 0)] }).travel, [0, 0]);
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
