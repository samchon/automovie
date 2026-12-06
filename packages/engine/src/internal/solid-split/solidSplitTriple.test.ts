import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidSplitTriple } from "./solidSplitTriple";

describe("solidSplitTriple", () => {
  test("reads the i-th packed xyz triple", () => {
    const buffer: number[] = [0, 1, 2, 3, 4, 5];
    assert.deepEqual(solidSplitTriple(buffer, 0), { x: 0, y: 1, z: 2 });
    assert.deepEqual(solidSplitTriple(buffer, 1), { x: 3, y: 4, z: 5 });
  });
});
