import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { quaternionRowFromBasis } from "./quaternionRowFromBasis";

describe("quaternionRowFromBasis", () => {
  const s: number = Math.SQRT1_2;

  test("writes the identity for the standard basis", () => {
    const out: number[] = [7, 7, 7, 7, 7];
    quaternionRowFromBasis([1, 0, 0, 0, 1, 0, 0, 0, 1], 0, 3, 6, out, 1);
    assert.deepEqual(out, [7, 0, 0, 0, 1]);
  });

  test("writes a quarter turn about Z from its rotated columns", () => {
    // +X goes to +Y and +Y to -X; the columns sit at 9, 3 and 0.
    const m: number[] = [0, 0, 1, -1, 0, 0, 5, 5, 5, 0, 1, 0];
    const out: Float64Array = new Float64Array(4);
    quaternionRowFromBasis(m, 9, 3, 0, out, 0);
    assert.equal(out[0], 0);
    assert.equal(out[1], 0);
    assert.ok(Math.abs(out[2]! - s) <= 1e-15);
    assert.ok(Math.abs(out[3]! - s) <= 1e-15);
  });

  test("writes a half turn about X over its own input columns", () => {
    // +Y goes to -Y and +Z to -Z: the dominant-diagonal branch.
    const m: number[] = [1, 0, 0, 0, -1, 0, 0, 0, -1];
    quaternionRowFromBasis(m, 0, 3, 6, m, 0);
    assert.deepEqual(m.slice(0, 4), [1, 0, 0, 0]);
  });
});
