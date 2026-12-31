import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsRankedProgram } from "./AutoMovieKinematicsRankedProgram";

const rank = (rows: readonly (readonly number[])[], lower: readonly number[], upper: readonly number[] = lower, weights: readonly number[] | null = null): AutoMovieKinematicsRankedProgram.IRank => ({
  matrix: Float64Array.from(rows.flat()), lower: Float64Array.from(lower), upper: Float64Array.from(upper),
  weights: weights ? Float64Array.from(weights) : null,
});
const solve = (size: number, ranks: readonly AutoMovieKinematicsRankedProgram.IRank[]): AutoMovieKinematicsRankedProgram.IStep =>
  acceptStaged(AutoMovieKinematicsRankedProgram.solve({ size, ranks, weights: new Float64Array(size).fill(1), start: null, rounds: 50 }));
const near = (actual: ArrayLike<number> | undefined, expected: readonly number[]): void => {
  assert.ok(actual !== undefined && actual.length === expected.length);
  expected.forEach((value, index) => assert.ok(Math.abs(actual[index]! - value) < 1e-9, `${index}: ${actual[index]}`));
};

describe("Ranks one inside the other", (): void => {
  test("a stronger rank stays exact, whatever a weaker one weighs", (): void => {
    const { step, missed } = solve(2, [rank([[1, 1]], [2]), rank([[1, 0], [0, 1]], [5, 5], [5, 5], [1e6, 1e6])]);
    near(step, [1, 1]);
    near(missed[0], [0]);
    near(missed[1], [-4, -4]);
  });

  test("equal ranks share what is missing by their weights", (): void => {
    near(solve(1, [rank([[1], [1]], [0, 3], [0, 3], [2, 1])]).step, [1]);
  });

  test("rows that say the same do no harm", (): void => {
    near(solve(2, [rank([[1, 0], [1, 0], [2, 0]], [1, 1, 2]), rank([[0, 1]], [4])]).step, [1, 4]);
  });

  test("a bound that is not reached asks for nothing", (): void => {
    const { step, active } = solve(2, [rank([[1, 0], [0, 1]], [-1, -1], [1, 1]), rank([[1, 0]], [0.5])]);
    near(step, [0.5, 0]);
    assert.equal(active[0]?.length, 0);
  });

  test("when a coordinate meets its bound the others take over", (): void => {
    const { step, missed } = solve(3, [rank([[1, 0, 0]], [-Infinity], [0.5]), rank([[1, 1, 1]], [3])]);
    near(step, [0.5, 1.25, 1.25]);
    near(missed[1], [0]);
  });

  test("freedom that nothing asks for costs least", (): void => {
    const { step } = acceptStaged(AutoMovieKinematicsRankedProgram.solve({
      size: 2, ranks: [rank([[1, 1]], [3])], weights: Float64Array.of(1, 2), start: null, rounds: 50,
    }));
    near(step, [2, 1]);
  });

  test("a start changes the rounds and not the answer", (): void => {
    const ranks = [rank([[1, 0], [0, 1]], [-1, -1], [1, 1]), rank([[1, 2]], [9])];
    const first = solve(2, ranks);
    const again = acceptStaged(AutoMovieKinematicsRankedProgram.solve({ size: 2, ranks, weights: Float64Array.of(1, 1), start: first.active, rounds: 50 }));
    near(again.step, [...first.step]);
    assert.ok(again.rounds <= first.rounds);
    const run = (rounds: number) => acceptStaged(AutoMovieKinematicsRankedProgram.solve({
      size: 2, ranks, weights: Float64Array.of(1, 1), start: null, rounds, tolerance: 1e-10,
    }));
    const settled = run(50);
    assert.equal(settled.stopped, "settled");
    near(settled.step, [...first.step]);
    assert.ok(settled.pressures[0]!.length > 0);
    for (const [i, row] of settled.pressures.entries()) {
      assert.equal(row.length, settled.active[i]!.length);
      assert.ok(row.every(Number.isFinite));
    }
    assert.equal(run(1).stopped, "rounds");
  });

  test("nothing asked is nothing done", (): void => {
    near(solve(3, []).step, [0, 0, 0]);
  });

  test("without unknowns every row is read from its bounds", (): void => {
    near(solve(0, [rank([[], []], [1, -2], [3, -1])]).missed[0], [-1, 1]);
  });

  test("a program without sense is refused where it is wrong", (): void => {
    const refuse = (ranks: readonly AutoMovieKinematicsRankedProgram.IRank[], weights: readonly number[]): readonly (string | number)[] | undefined => {
      const answer = AutoMovieKinematicsRankedProgram.solve({ size: 2, ranks, weights: Float64Array.from(weights), start: null, rounds: 50 });
      return answer.success ? undefined : answer.errors[0]?.segments;
    };
    assert.deepEqual(refuse([rank([[1, 0]], [0]), rank([[1, 0], [0, 1]], [0, 2], [0, 1])], [1, 1]), ["ranks", 1, "lower", 1]);
    assert.deepEqual(refuse([rank([[1]], [0])], [1, 1]), ["ranks", 0, "matrix"]);
    assert.deepEqual(refuse([], [1, 0]), ["weights", 1]);
    assert.deepEqual(refuse([], [1]), ["weights"]);
  });

  test("the same multi-rank constrained program gives the same step across row and unit scales", (): void => {
    for (const rowScale of [1e-3, 1, 1e3, 1e5]) {
      const { step, missed } = solve(3, [
        rank([[rowScale, 0, 0]], [-Infinity], [0.5 * rowScale]),
        rank([[rowScale, rowScale, rowScale]], [3 * rowScale]),
        rank([[0, rowScale, -rowScale]], [0]),
      ]);
      near(step, [0.5, 1.25, 1.25]);
      assert.ok(Math.abs(missed[1]![0]!) <= 1e-8 * rowScale);
      assert.ok(Math.abs(missed[2]![0]!) <= 1e-8 * rowScale);
    }
  });
});
