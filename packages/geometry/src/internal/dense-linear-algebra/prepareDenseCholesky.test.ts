import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareDenseCholesky } from "./prepareDenseCholesky";
import { solveDenseSystem } from "./solveDenseSystem";

describe("prepareDenseCholesky", () => {
  test("solves symmetric positive-definite systems for repeated right sides with damping", () => {
    // Symmetric PSD matrix G = J^T J plus diagonal damping mu = 0.25.
    const gram: number[][] = [
      [4, 2, -2],
      [2, 10, 1],
      [-2, 1, 6],
    ];
    const damping: number = 0.25;
    const solve = prepareDenseCholesky(gram, damping);
    assert.ok(solve !== null);
    const dampedMatrix: number[][] = gram.map((row: number[], i: number): number[] =>
      row.map((v: number, j: number): number => (i === j ? v + damping : v)),
    );
    for (const rhs of [
      [1, -3, 2],
      [0.5, 4, -1.5],
      [0, 0, 1],
    ]) {
      const expected: number[] | null = solveDenseSystem(dampedMatrix, rhs);
      assert.ok(expected !== null);
      const actual: number[] = solve(rhs);
      assert.equal(actual.length, expected.length);
      for (let i: number = 0; i < expected.length; ++i)
        assert.ok(
          Math.abs(actual[i]! - expected[i]!) <= 1e-13,
          `entry ${i}: actual ${actual[i]} vs expected ${expected[i]}`,
        );
    }
  });

  test("returns null for singular or indefinite matrices", () => {
    assert.equal(
      prepareDenseCholesky([
        [1, 2],
        [2, 4],
      ]),
      null,
    );
    assert.equal(
      prepareDenseCholesky([
        [1, 0],
        [0, -1],
      ]),
      null,
    );
    // 1/7 - (1/sqrt(7))^2 is zero, and rounding leaves 2.8e-17 of it.
    assert.equal(
      prepareDenseCholesky([
        [7, 1],
        [1, 1 / 7],
      ]),
      null,
    );
  });

  test("solves a system whose unknowns differ in unit, where nothing cancels", () => {
    const solve = prepareDenseCholesky([
      [1, 0],
      [0, 1e-16],
    ]);
    assert.ok(solve !== null);
    const [x, y] = solve([2, 3e-16]);
    assert.ok(Math.abs(x! - 2) <= 1e-15);
    assert.ok(Math.abs(y! - 3) <= 1e-15);
  });

  test("solves symmetric positive-definite systems with vector Marquardt diagonal damping", () => {
    const gram: number[][] = [
      [4, 2, -2],
      [2, 10, 1],
      [-2, 1, 6],
    ];
    const damping: readonly number[] = [0.5, 4.0, 0.125];
    const solve = prepareDenseCholesky(gram, damping);
    assert.ok(solve !== null);
    const dampedMatrix: number[][] = gram.map((row: number[], i: number): number[] =>
      row.map((v: number, j: number): number => (i === j ? v + damping[i]! : v)),
    );
    const rhs: number[] = [3, -2, 5];
    const expected: number[] | null = solveDenseSystem(dampedMatrix, rhs);
    assert.ok(expected !== null);
    const actual: number[] = solve(rhs);
    for (let i: number = 0; i < expected.length; ++i)
      assert.ok(
        Math.abs(actual[i]! - expected[i]!) <= 1e-13,
        `entry ${i}: actual ${actual[i]} vs expected ${expected[i]}`,
      );
  });
});
