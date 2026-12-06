import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isSoftBodyEndRow } from "./isSoftBodyEndRow";

test("marks the first and the last row only", () => {
  assert.deepEqual(
    [0, 1, 2, 3].map((row: number): boolean => isSoftBodyEndRow(row, 4)),
    [true, false, false, true],
  );
});

test("marks the only row of a one-row lattice", () => {
  assert.equal(isSoftBodyEndRow(0, 1), true);
});
