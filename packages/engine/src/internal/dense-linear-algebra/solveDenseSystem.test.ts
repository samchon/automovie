import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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

  test("returns null for a singular matrix and leaves its inputs unchanged", () => {
    const rows: number[][] = [[1, 2], [2, 4]];
    assert.equal(solveDenseSystem(rows, [1, 2]), null);
    assert.deepEqual(rows, [[1, 2], [2, 4]]);
  });
});
