import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { multiplyQuaternionRows } from "./multiplyQuaternionRows";

describe("multiplyQuaternionRows", () => {
  test("writes the Hamilton product i j = k at the given offsets", () => {
    const a: number[] = [9, 1, 0, 0, 0];
    const b: number[] = [9, 9, 0, 1, 0, 0];
    const out: number[] = [7, 7, 7, 7, 7, 7];
    multiplyQuaternionRows(a, 1, b, 2, out, 2);
    assert.deepEqual(out, [7, 7, 0, 0, 1, 0]);
  });

  test("multiplies (1, 2, 3; 4) by (5, 6, 7; 8) in xyzw order", () => {
    // w = 4 * 8 - (1, 2, 3) . (5, 6, 7) = -6;
    // v = 4 (5, 6, 7) + 8 (1, 2, 3) + (1, 2, 3) x (5, 6, 7) = (24, 48, 48).
    const out: Float64Array = new Float64Array(4);
    multiplyQuaternionRows([1, 2, 3, 4], 0, [5, 6, 7, 8], 0, out, 0);
    assert.deepEqual([...out], [24, 48, 48, -6]);
  });

  test("leaves a quaternion unchanged when multiplied by the identity", () => {
    const out: Float64Array = new Float64Array(4);
    multiplyQuaternionRows([0, 0, 0, 1], 0, [0.5, -0.5, 0.25, 2], 0, out, 0);
    assert.deepEqual([...out], [0.5, -0.5, 0.25, 2]);
  });
});
