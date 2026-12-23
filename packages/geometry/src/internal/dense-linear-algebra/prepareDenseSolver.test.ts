import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareDenseSolver } from "./prepareDenseSolver";
import { solveDenseSystem } from "./solveDenseSystem";

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, at: number): void => assert.ok(Math.abs(value - expected[at]!) <= 1e-12, `x[${at}] ${value}`));
}

describe("prepareDenseSolver", () => {
  const rows: number[][] = [
    [0, 2, 1],
    [3, 1, -1],
    [1, -1, 2],
  ];

  test("solves several right sides from one factorization", () => {
    const solve = prepareDenseSolver(rows)!;
    for (const x of [[1, 2, 3], [-1, 0, 0.5]]) {
      const b: number[] = rows.map((row: number[]): number => row.reduce((s: number, a: number, j: number) => s + a * x[j]!, 0));
      const found: number[] = solve(b);
      assert.ok(found.every((v: number, j: number): boolean => Math.abs(v - x[j]!) <= 1e-14), `${found}`);
    }
  });

  test("matches the augmented solve bit for bit", () => {
    const solve = prepareDenseSolver(rows)!;
    const b: number[] = [0.1, -0.7, 2.3];
    assert.deepEqual(solve(b), solveDenseSystem(rows, b));
  });

  test("owns a copy of the coefficients", () => {
    const copy: number[][] = rows.map((row: number[]): number[] => [...row]);
    const solve = prepareDenseSolver(copy)!;
    const before: number[] = solve([1, 2, 3]);
    copy[0]![1] = 100;
    assert.deepEqual(solve([1, 2, 3]), before);
  });

  test("solves a small system, pivots past a zero lead and judges pivots by relative scale", () => {
    // 2 x + y = 3, x + 3 y = 5 gives (0.8, 1.4); the right side (1, 3) gives (0, 1).
    const solve = prepareDenseSolver([[2, 1], [1, 3]])!;
    near(solve([3, 5]), [0.8, 1.4]);
    near(solve([1, 3]), [0, 1]);
    near(prepareDenseSolver([[0, 1], [1, 0]])!([2, 3]), [3, 2]);
    near(prepareDenseSolver([[1e-20, 0], [0, 2e-20]])!([1e-20, 4e-20]), [1, 2]);
  });

  test("returns null at the pivot gate", () => {
    assert.equal(prepareDenseSolver([[1, 1], [1, 1]]), null);
    assert.equal(prepareDenseSolver([[1, 2], [2, 4]]), null);
  });

  test("returns null where the entries or the elimination overflow", () => {
    // 1e200 squared, as a normal matrix has it.
    assert.equal(prepareDenseSolver([[1e200 * 1e200]]), null);
    // The second pivot is 1e308 + 1e308.
    assert.equal(prepareDenseSolver([[1, 1e308], [-1, 1e308]]), null);
    assert.equal(solveDenseSystem([[1, 1e308], [-1, 1e308]], [1, 1]), null);
  });

  test("solves the empty system to the empty vector", () => {
    assert.deepEqual(prepareDenseSolver([])?.([]), []);
  });
});
