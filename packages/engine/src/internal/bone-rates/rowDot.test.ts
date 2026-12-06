import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rowDot } from "./rowDot";

describe("rowDot", (): void => {
  test("keeps the unit a naive sum loses between two cancelling terms", (): void => {
    const scratch = new Float64Array(4).fill(Number.NaN);
    rowDot(scratch, [1e16, 1, -1e16], [1, 1, 1], 0);
    // 1e16 + 1 rounds to 1e16 (ulp 2); the low word keeps the 1.
    assert.equal(scratch[0], 0);
    assert.equal(scratch[1], 1);
    assert.equal(scratch[2], 2e16);
    assert.equal(scratch[3], 1);
  });

  test("starts from the constant and its magnitude", (): void => {
    const scratch = new Float64Array(4);
    rowDot(scratch, [2, -3], [0.5, 2], -4);
    // -4 + 1 - 6 = -9; |−4| + 1 + 6 = 11.
    assert.equal(scratch[0]! + scratch[1]!, -9);
    assert.equal(scratch[2]! + scratch[3]!, 11);
  });

  test("leaves the magnitude words clear when not asked", (): void => {
    const scratch = new Float64Array(4).fill(7);
    rowDot(scratch, [1], [1], 5, false);
    assert.equal(scratch[0], 6);
    assert.equal(scratch[2], 0);
    assert.equal(scratch[3], 0);
  });
});
