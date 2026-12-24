import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareDenseSolver } from "./prepareDenseSolver";
import { prepareDenseSolverPair } from "./prepareDenseSolverPair";

// The first pivot is zero and the third column has its greatest entry last, so the rows
// are ordered in a ring and an order that is read the wrong way round shows.
const ROWS: readonly (readonly number[])[] = [
  [0, 2, 1, -3],
  [1, -1, 4, 2],
  [5, 3, 0, 1],
  [2, 6, -7, 4],
];

test("one factorisation solves a system and its transpose", (): void => {
  const pair = prepareDenseSolverPair(ROWS);
  assert.ok(pair);
  const wanted: readonly number[] = [3, -2, 0.5, 7];
  const forward: number[] = ROWS.map((row) => row.reduce((sum, value, i) => sum + value * wanted[i]!, 0));
  const backward: number[] = ROWS.map((_, i) => ROWS.reduce((sum, row, k) => sum + row[i]! * wanted[k]!, 0));
  for (let round: number = 0; round < 2; ++round) {
    for (const [i, value] of pair.solve(forward).entries()) assert.ok(nclose(value, wanted[i]!, 1e-12));
    for (const [i, value] of pair.solveTransposed(backward).entries()) assert.ok(nclose(value, wanted[i]!, 1e-12));
  }
  assert.deepEqual(pair.solve(forward), prepareDenseSolver(ROWS)!(forward));
});

test("a singular matrix has neither solver", (): void => {
  assert.equal(prepareDenseSolverPair([[1, 2], [2, 4]]), null);
});
