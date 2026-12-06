import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { normalizeQuaternionRow } from "./normalizeQuaternionRow";

describe("normalizeQuaternionRow", () => {
  test("scales a 3-4-5 quaternion to unit length in place", () => {
    const q: number[] = [8, 0, 3, 0, 4, 8];
    normalizeQuaternionRow(q, 1);
    assert.deepEqual(q, [8, 0, 3 / 5, 0, 4 / 5, 8]);
  });

  test("replaces a zero quaternion with the identity", () => {
    const q: number[] = [0, 0, -0, 0];
    normalizeQuaternionRow(q, 0);
    assert.deepEqual(q, [0, 0, 0, 1]);
  });
});
