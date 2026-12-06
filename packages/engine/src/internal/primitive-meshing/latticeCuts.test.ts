import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { latticeCuts } from "./latticeCuts";

describe("latticeCuts", () => {
  test("adds the lattice lines strictly inside the span between its ends", () => {
    assert.deepEqual(latticeCuts(0.5, 3.5, 0, 1, 5), [0.5, 1, 2, 3, 3.5]);
    // A line within the clip epsilon of an end is the end itself.
    assert.deepEqual(latticeCuts(1, 3, 0, 1, 5), [1, 2, 3]);
    assert.deepEqual(latticeCuts(1 + 1e-11, 3, 0, 1, 5), [1 + 1e-11, 2, 3]);
  });

  test("returns only the ends for a lattice outside the span and sorts a reversed lattice", () => {
    assert.deepEqual(latticeCuts(0, 1, 5, 1, 3), [0, 1]);
    assert.deepEqual(latticeCuts(0, 4, 3, -1, 3), [0, 1, 2, 3, 4]);
  });
});
