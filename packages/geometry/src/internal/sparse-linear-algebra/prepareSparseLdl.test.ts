import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import type { ISparseLdl } from "./ISparseLdl";
import { prepareSparseLdl } from "./prepareSparseLdl";
import { solveSparseLdl } from "./solveSparseLdl";

/** A square grid of springs of 1 and 2, each corner held to the ground by a half. */
const SIDE: number = 6;
const EDGES: IQuadraticEdge[] = [];
for (let i: number = 0; i < SIDE * SIDE; ++i) {
  if (i % SIDE < SIDE - 1) EDGES.push({ row: i, column: i + 1, value: -1 });
  if (i + SIDE < SIDE * SIDE) EDGES.push({ row: i, column: i + SIDE, value: -2 });
}
const DIAGONAL: Float64Array = new Float64Array(SIDE * SIDE).fill(0.5);
for (const { row, column, value } of EDGES) {
  DIAGONAL[row]! -= value;
  DIAGONAL[column]! -= value;
}

/** The matrix times small whole numbers, which binary64 holds exactly. */
function load(answer: (row: number) => number): Float64Array {
  const out: Float64Array = DIAGONAL.map((value, i) => value * answer(i));
  for (const { row, column, value } of EDGES) {
    out[row]! += value * answer(column);
    out[column]! += value * answer(row);
  }
  return out;
}

describe("prepareSparseLdl", (): void => {
  test("one factor gives the answers of a grid of springs, for one load and for eight", (): void => {
    const factor: ISparseLdl = prepareSparseLdl(DIAGONAL, EDGES)!;
    const answers: ((row: number) => number)[] = Array.from({ length: 8 }, (_, c) =>
      (row: number): number => (row * (c + 3)) % 7 - 3);
    const loads: Float64Array[] = answers.map(load);
    const together: Float64Array = new Float64Array(8 * DIAGONAL.length);
    loads.forEach((one, c) => one.forEach((value, i) => { together[8 * i + c] = value; }));
    const eight: Float64Array = solveSparseLdl(factor, together, 8);
    loads.forEach((one, c) => {
      solveSparseLdl(factor, one, 1).forEach((value, i) => {
        // The least eigenvalue is a half and the greatest at most 12.5, so the matrix is told to 25 roundings a row.
        assert.ok(Math.abs(value - answers[c]!(i)) < 1e-12, `${value} at ${i}`);
        assert.equal(eight[8 * i + c], value);
      });
    });
  });

  test("a row that only its own rounding holds is lifted, and an empty row has no factor", (): void => {
    // Two corners tied by 1 without ground: the second pivot is 1 - 1 = 0 and becomes four roundings of 1.
    const tied: ISparseLdl = prepareSparseLdl(Float64Array.of(1, 1), [{ row: 0, column: 1, value: -1 }])!;
    assert.deepEqual([...tied.inverses].sort((a, b) => a - b), [1, 1 / (4 * Number.EPSILON)]);
    assert.equal(prepareSparseLdl(Float64Array.of(1, 0), []), undefined);
  });
});
