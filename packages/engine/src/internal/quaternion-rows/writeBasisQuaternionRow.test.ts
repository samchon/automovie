import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { writeBasisQuaternionRow } from "./writeBasisQuaternionRow";

describe("writeBasisQuaternionRow", () => {
  test("writes the components at the offset and normalizes them", () => {
    const out: number[] = [7, 7, 7, 7, 7, 7];
    writeBasisQuaternionRow(0, 0, 3, 4, out, 1);
    assert.deepEqual(out, [7, 0, 0, 3 / 5, 4 / 5, 7]);
  });

  test("writes the identity for zero components", () => {
    const out: Float64Array = new Float64Array(4);
    writeBasisQuaternionRow(0, 0, 0, 0, out, 0);
    assert.deepEqual([...out], [0, 0, 0, 1]);
  });
});
