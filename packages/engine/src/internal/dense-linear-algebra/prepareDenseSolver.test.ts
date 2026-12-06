import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareDenseSolver } from "./prepareDenseSolver";
import { solveDenseSystem } from "./solveDenseSystem";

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

  test("returns null at the pivot gate", () => {
    assert.equal(prepareDenseSolver([[1, 1], [1, 1]]), null);
  });
});
