import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { foldSlot } from "./foldSlot";

test("folds each mirror pair of the twelve offsets into one shared slot", () => {
  const offsets: [number, number, 0 | 1 | 2][] = [
    [-1, 0, 0],
    [1, 0, 0],
    [0, -1, 0],
    [0, 1, 0],
    [-1, -1, 1],
    [1, -1, 1],
    [-1, 1, 1],
    [1, 1, 1],
    [-2, 0, 2],
    [2, 0, 2],
    [0, -2, 2],
    [0, 2, 2],
  ];
  // Structural along columns then rows, lower then upper diagonals, bending
  // along columns then rows.
  assert.deepEqual(offsets.map(foldSlot), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
});
