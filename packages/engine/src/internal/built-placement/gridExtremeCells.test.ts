import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { gridExtremeCells } from "./gridExtremeCells";

void test("returns the two ends of a single row", (): void => {
  assert.deepEqual(gridExtremeCells(3, 5), [
    { column: 0, row: 0 },
    { column: 2, row: 0 },
  ]);
});

void test("returns the four corners of a full grid", (): void => {
  assert.deepEqual(gridExtremeCells(6, 3), [
    { column: 0, row: 0 },
    { column: 2, row: 0 },
    { column: 0, row: 1 },
    { column: 2, row: 1 },
  ]);
});

void test("adds the last full row's far cell when the final row is short", (): void => {
  assert.deepEqual(gridExtremeCells(7, 3), [
    { column: 0, row: 0 },
    { column: 2, row: 0 },
    { column: 0, row: 2 },
    { column: 0, row: 2 },
    { column: 2, row: 1 },
  ]);
});
