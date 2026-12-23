import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareDenseCholesky } from "./prepareDenseCholesky";
import { solveDenseSystem } from "./solveDenseSystem";
import { solveFlatDenseSystem } from "./solveFlatDenseSystem";

const flat = (rows: number[][], right: number[]): Float64Array =>
  Float64Array.from(rows.flatMap((row, i) => [...row, right[i]!]));

describe("preparePivotGate", (): void => {
  test("a system keeps its answer when its rows and columns change unit", (): void => {
    const rows: number[][] = [[2, 1, -1], [1, 3, 2], [1, -1, 4]];
    const x: number[] = [1, -2, 3];
    for (const down of [1, 2 ** -60, 2 ** 60])
      for (const across of [1, 2 ** -60, 2 ** 60]) {
        // The second row and the third column are written in other units.
        const scaled: number[][] = rows.map((row, i) =>
          row.map((value, j) => value * (i === 1 ? down : 1) * (j === 2 ? across : 1)));
        const right: number[] = scaled.map((row) =>
          row.reduce((sum, value, j) => sum + value * x[j]! / (j === 2 ? across : 1), 0));
        const wanted: number[] = [x[0]!, x[1]!, x[2]! / across];
        for (const found of [solveDenseSystem(scaled, right), solveFlatDenseSystem(flat(scaled, right), 3)]) {
          assert.ok(found !== null);
          for (let i: number = 0; i < 3; ++i)
            assert.ok(Math.abs(found[i]! / wanted[i]! - 1) < 1e-13);
        }
      }
  });

  test("a row that depends on the others is refused in any unit", (): void => {
    for (const unit of [1e-9, 1, 1e9]) {
      const first: number[] = [0.1, 0.7, 0.3];
      const second: number[] = [0.9, 0.2, 0.6];
      const rows: number[][] = [first, second, first.map((value, i) => unit * (value / 3 + second[i]! / 7))];
      assert.equal(solveDenseSystem(rows, [1, 2, 3]), null);
      assert.equal(solveFlatDenseSystem(flat(rows, [1, 2, 3]), 3), null);
    }
  });

  test("a positive diagonal is factored however unlike its entries are", (): void => {
    const solve = prepareDenseCholesky([[1, 0], [0, 1e-30]]);
    assert.ok(solve !== null);
    const [x, y] = solve([2, 3e-30]);
    assert.ok(Math.abs(x! - 2) < 1e-15 && Math.abs(y! - 3) < 1e-14);
    // The second of two equal axes leaves nothing but rounding.
    const third: number = 1 / 3;
    assert.equal(prepareDenseCholesky([[third, third * 1e-9], [third * 1e-9, third * 1e-18]]), null);
  });
});
