import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import { cascadeEquations } from "../test/cascadeEquations";

function solve(size: number, ranks: AutoMovieKinematicsRankedProgram.IRank[], rounds = 100, start: AutoMovieKinematicsRankedProgram.IProps["start"] = null, cost = 1): AutoMovieKinematicsRankedProgram.IStep {
  const result = AutoMovieKinematicsRankedProgram.solve({ size, weights: new Float64Array(size).fill(cost), start, ranks, rounds });
  assert.ok(result.success);
  return result.value;
}

function rank(rows: number[][], lower: number[], upper = lower): AutoMovieKinematicsRankedProgram.IRank {
  return { matrix: Float64Array.from(rows.flat()), lower: Float64Array.from(lower), upper: Float64Array.from(upper), weights: null };
}

test("the first rank trades only the misses of its own connected rows", () => {
  for (const size of [2, 9])
    for (const length of [1, 1e8])
      for (const reverse of [false, true]) {
        const x = new Array<number>(size).fill(0);
        const y = x.slice();
        x[0] = 1;
        y[1] = length;
        const answer = solve(size, [reverse ? rank([y, x, x], [0, 3, 1]) : rank([x, x, y], [1, 3, 0])]);
        assert.equal(answer.stopped, "settled");
        assert.ok(Math.abs(answer.step[0]! - 2) < 1e-8);
        assert.equal(answer.step[1], 0);
        const missed = Array.from(answer.missed[0]!);
        if (reverse) missed.reverse();
        assert.ok(Math.abs(missed[0]! - 1) + Math.abs(missed[1]! + 1) < 1e-8);
      }
});

test("the reference and production solvers preserve a scalar equation in its original units", () => {
  for (const length of [1e-200, 1e-6, 1, 1e200]) {
    const rows = [[length]];
    const values = [length];
    assert.deepEqual(cascadeEquations(1, [{ rows, values }]), [1]);
    for (const cost of [1, 1e-240]) {
      const answer = solve(1, [rank(rows, values)], 100, null, cost);
      assert.equal(answer.stopped, "settled");
      assert.ok(Math.abs(answer.step[0]! - 1) < 1e-12);
      assert.ok(Math.abs(answer.missed[0]![0]! / length) < 1e-12);
    }
  }
});

test("pressures reconstruct the absolute step in the original row order across the length split", () => {
  for (const length of [31, 32, 100]) {
    const rows = [rank([[1, 0], [0, 1]], [-5, -5], [5, 5]), rank([[0, 1], [length, 0]], [1, length])];
    const answer = solve(2, rows);
    assert.equal(answer.stopped, "settled");
    assert.deepEqual(Array.from(answer.active[1]!), [0, 1]);
    assert.ok(Math.abs(answer.pressures[1]![0]! - 1) < 1e-8);
    assert.ok(Math.abs(answer.pressures[1]![1]! * length - 1) < 1e-8);
  }
});

test("a full start reuses the first pivot and every attempted partition consumes the same budget", () => {
  const rows = [rank([[1]], [1], [5])];
  const cold = solve(1, rows);
  const warm = solve(1, rows, 100, cold.active);
  assert.deepEqual(warm.step, cold.step);
  assert.ok(warm.rounds < cold.rounds);
  for (const rounds of [1, 2, 3, 4]) {
    const answer = solve(1, [...rows, rank([[100], [1]], [600, 1])], rounds);
    assert.ok(answer.rounds <= rounds);
    assert.equal(answer.missed.length, 2);
    assert.equal(answer.missed[1]!.length, 2);
  }
});
