import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { solveDenseSystem } from "./solveDenseSystem";

describe("solveDenseSystem", () => {
  test("solves a system whose first pivot needs a row swap", () => {
    // [[0, 1], [2, 3]] x = (4, 13) has x = (0.5, 4).
    assert.deepEqual(solveDenseSystem([[0, 1], [2, 3]], [4, 13]), [0.5, 4]);
  });

  test("recovers a known solution of a 3×3 system", () => {
    const rows: number[][] = [
      [4, -2, 1],
      [-2, 4, -2],
      [1, -2, 4],
    ];
    const x: number[] = [1, -1, 2];
    const b: number[] = rows.map((row: number[]): number => row.reduce((s: number, a: number, j: number) => s + a * x[j]!, 0));
    const found: number[] | null = solveDenseSystem(rows, b);
    assert.ok(found !== null && found.every((v: number, j: number): boolean => Math.abs(v - x[j]!) <= 1e-14));
  });

  test("pivots a four-row system with a zero leading entry and refuses dependent rows", () => {
    const solution = solveDenseSystem([[0, 1, 2, 0], [3, 0, 1, 2], [1, 1, 1, 1], [2, -1, 0, 4]], [4, 7, 2.5, 6]);
    assert.ok(solution !== null);
    assert.equal(solution.length, 4);
    solution.forEach((value: number, index: number): void =>
      assert.ok(Math.abs(value - [1, -2, 3, 0.5][index]!) <= 1e-12, `x[${index}] ${value}`),
    );
    assert.equal(solveDenseSystem([[1, 2, 3, 4], [2, 4, 6, 8], [0, 1, 0, 0], [0, 0, 1, 0]], [1, 2, 3, 4]), null);
  });

  test("returns null for a singular matrix and leaves its inputs unchanged", () => {
    const rows: number[][] = [[1, 2], [2, 4]];
    assert.equal(solveDenseSystem(rows, [1, 2]), null);
    assert.deepEqual(rows, [[1, 2], [2, 4]]);
  });
});
