import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { rotateJointAxisInto } from "./rotateJointAxisInto";

describe("rotateJointAxisInto", () => {
  test("writes the axis turned a quarter about +z into three cells from the offset", () => {
    const half: number = Math.SQRT1_2;
    const columns: Float64Array = new Float64Array(6);
    rotateJointAxisInto(
      { x: 0, y: 0, z: half, w: half },
      { x: 1, y: 0, z: 0 },
      columns,
      3,
    );
    assert.deepEqual(Array.from(columns.subarray(0, 3)), [0, 0, 0]);
    assert.ok(Math.abs(columns[3]!) <= 1e-15);
    assert.ok(Math.abs(columns[4]! - 1) <= 1e-15);
    assert.equal(columns[5], 0);
  });

  test("leaves the axis unchanged under the identity", () => {
    const columns: Float64Array = new Float64Array(3);
    rotateJointAxisInto({ x: 0, y: 0, z: 0, w: 1 }, { x: 2, y: -3, z: 5 }, columns, 0);
    assert.deepEqual(Array.from(columns), [2, -3, 5]);
  });
});
