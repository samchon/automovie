import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { cap } from "./cap";

describe("cap", () => {
  test("fans a bottom ring to its apex in ring order", () => {
    const indices: number[] = [];
    cap(indices, [1, 2, 3], 0, false);
    assert.deepEqual(indices, [0, 1, 2, 0, 2, 3, 0, 3, 1]);
  });

  test("reverses each triangle for a top cap and appends to existing indices", () => {
    const indices: number[] = [9];
    cap(indices, [1, 2, 3], 0, true);
    assert.deepEqual(indices, [9, 0, 2, 1, 0, 3, 2, 0, 1, 3]);
  });
});
