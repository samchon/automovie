import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cordCellNeighbours } from "./cordCellNeighbours";

test("reads a cell and its two neighbours, reusing the output array", () => {
  const cells: number[] = [7, 7, 7, 7, 7];
  cordCellNeighbours(5, cells);
  assert.deepEqual(cells, [4, 5, 6]);
  cordCellNeighbours(-1, cells);
  assert.deepEqual(cells, [-2, -1, 0]);
});

test("widens the query to three cells each way at the precision fringe", () => {
  const cells: number[] = [];
  cordCellNeighbours(2 ** 51, cells);
  assert.deepEqual(cells, [
    2 ** 51 - 3,
    2 ** 51 - 2,
    2 ** 51 - 1,
    2 ** 51,
    2 ** 51 + 1,
    2 ** 51 + 2,
    2 ** 51 + 3,
  ]);
  cordCellNeighbours(-(2 ** 51 - 2), cells);
  assert.equal(cells.length, 7);
});

test("excludes an axis beyond the precision fringe", () => {
  const cells: number[] = [1, 2, 3];
  cordCellNeighbours(2 ** 51 + 4, cells);
  assert.deepEqual(cells, []);
});
