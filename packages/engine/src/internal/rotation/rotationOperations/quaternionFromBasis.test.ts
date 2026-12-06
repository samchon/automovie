import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { quaternionFromBasis } from "./quaternionFromBasis";

describe("quaternionFromBasis", () => {
  const x = { x: 1, y: 0, z: 0 };
  const y = { x: 0, y: 1, z: 0 };
  const z = { x: 0, y: 0, z: 1 };

  test("reads the identity basis", () => {
    assert.deepEqual(quaternionFromBasis(x, y, z), { x: 0, y: 0, z: 0, w: 1 });
  });

  test("reads a quarter turn about +Z as a unit quaternion", () => {
    const q = quaternionFromBasis(y, { x: -1, y: 0, z: 0 }, z);
    assert.equal(q.x, 0);
    assert.equal(q.y, 0);
    assert.ok(Math.abs(q.z - Math.SQRT1_2) <= 2e-16, `${q.z}`);
    assert.ok(Math.abs(q.w - Math.SQRT1_2) <= 2e-16, `${q.w}`);
    assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) <= 2e-16);
  });

  test("reads a half turn about +X", () => {
    assert.deepEqual(quaternionFromBasis(x, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: -1 }), {
      x: 1,
      y: 0,
      z: 0,
      w: 0,
    });
  });
});
