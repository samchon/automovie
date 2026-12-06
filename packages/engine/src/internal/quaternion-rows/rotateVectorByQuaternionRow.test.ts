import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rotateVectorByQuaternionRow } from "./rotateVectorByQuaternionRow";

describe("rotateVectorByQuaternionRow", () => {
  test("turns a vector half a turn about Z", () => {
    const out: number[] = [7, 7, 7, 7];
    rotateVectorByQuaternionRow([0, 0, 1, 0], 0, [9, 1, 2, 3], 1, out, 1);
    assert.deepEqual(out, [7, -1, -2, 3]);
  });

  test("turns +Y onto +Z a quarter turn about X", () => {
    const s: number = Math.SQRT1_2;
    const out: Float64Array = new Float64Array(3);
    rotateVectorByQuaternionRow([s, 0, 0, s], 0, [0, 1, 0], 0, out, 0);
    assert.equal(out[0], 0);
    assert.ok(Math.abs(out[1]!) <= 1e-15);
    assert.ok(Math.abs(out[2]! - 1) <= 1e-15);
  });

  test("leaves a vector unchanged under the identity", () => {
    const out: Float64Array = new Float64Array(3);
    rotateVectorByQuaternionRow([0, 0, 0, 1], 0, [0.25, -3, 8], 0, out, 0);
    assert.deepEqual([...out], [0.25, -3, 8]);
  });
});
