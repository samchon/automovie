import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { expQuaternion } from "./expQuaternion";
import { logQuaternion } from "./logQuaternion";

describe("expQuaternion", () => {
  test("turns a rotation vector into its unit quaternion", () => {
    const q = expQuaternion({ x: 0, y: Math.PI / 2, z: 0 });
    assert.ok(Math.abs(q.y - Math.SQRT1_2) <= 1e-15 && Math.abs(q.w - Math.SQRT1_2) <= 1e-15);
    assert.deepEqual(expQuaternion({ x: 0, y: 0, z: 0 }), { x: 0, y: 0, z: 0, w: 1 });
  });

  test("inverts the logarithm on the short arc", () => {
    for (const q of [{ x: 0.48, y: -0.6, z: 0, w: 0.64 }, { x: 0.5, y: 0.5, z: 0.5, w: 0.5 }]) {
      const back = expQuaternion(logQuaternion(q));
      for (const axis of ["x", "y", "z", "w"] as const) assert.ok(Math.abs(back[axis] - q[axis]) <= 1e-15);
    }
  });
});
