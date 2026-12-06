import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { logQuaternion } from "./logQuaternion";

describe("logQuaternion", () => {
  test("reads a quarter turn about y as its rotation vector", () => {
    const log = logQuaternion({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 });
    assert.equal(log.x, 0);
    assert.ok(Math.abs(log.y - Math.PI / 2) <= 1e-15);
    assert.equal(log.z, 0);
  });

  test("reads the same rotation from either quaternion sign and zero for identity", () => {
    const q = { x: 0.48, y: -0.6, z: 0, w: 0.64 };
    const positive = logQuaternion(q);
    const negative = logQuaternion({ x: -q.x, y: -q.y, z: -q.z, w: -q.w });
    for (const axis of ["x", "y", "z"] as const) assert.ok(Math.abs(positive[axis] - negative[axis]) <= 1e-15);
    assert.deepEqual(logQuaternion({ x: 0, y: 0, z: 0, w: 1 }), { x: 0, y: 0, z: 0 });
  });
});
