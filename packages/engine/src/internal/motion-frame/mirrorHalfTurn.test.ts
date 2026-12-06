import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mirrorHalfTurn } from "./mirrorHalfTurn";

describe("mirrorHalfTurn", () => {
  test("reads the mirror's world +Y as a pure quaternion", () => {
    assert.deepEqual(mirrorHalfTurn({ position: { x: 5, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }), { x: 0, y: 1, z: 0, w: 0 });
  });

  test("follows the mirror's rotation: a quarter turn about +X carries +Y to +Z", () => {
    const half = mirrorHalfTurn({ position: { x: 0, y: 0, z: 0 }, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } });
    assert.ok(Math.abs(half.x) < 1e-15 && Math.abs(half.y) < 1e-15);
    assert.ok(Math.abs(half.z - 1) < 1e-15);
    assert.equal(half.w, 0);
  });
});
