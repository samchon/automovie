import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readRotationVectorExponential } from "./readRotationVectorExponential";

describe("readRotationVectorExponential", () => {
  test("maps a quarter-turn vector about +Z to its unit quaternion", () => {
    // exp of (0, 0, pi/2) is (0, 0, sin pi/4, cos pi/4).
    const q = readRotationVectorExponential({ x: 0, y: 0, z: Math.PI / 2 }, Math.PI / 2);
    assert.equal(q.x, 0);
    assert.equal(q.y, 0);
    assert.ok(Math.abs(q.z - Math.SQRT1_2) <= 2e-16, `${q.z}`);
    assert.ok(Math.abs(q.w - Math.SQRT1_2) <= 2e-16, `${q.w}`);
  });

  test("maps a half-turn vector about +X to the pure +X quaternion", () => {
    const q = readRotationVectorExponential({ x: Math.PI, y: 0, z: 0 }, Math.PI);
    assert.ok(Math.abs(q.x - 1) <= 2e-16, `${q.x}`);
    assert.ok(Math.abs(q.w) <= 1e-16, `${q.w}`);
  });

  test("uses the half-angle limit below the small-angle threshold", () => {
    // sin(a / 2) / a tends to 1/2 as a tends to zero.
    const q = readRotationVectorExponential({ x: 1e-13, y: 0, z: -2e-13 }, 2.2e-13);
    assert.ok(Math.abs(q.x - 5e-14) <= 1e-28);
    assert.equal(q.y, 0);
    assert.ok(Math.abs(q.z + 1e-13) <= 1e-28);
    assert.ok(Math.abs(q.w - Math.cos(1.1e-13)) <= 1e-16);
  });

  test("reads the zero vector as the identity", () => {
    assert.deepEqual(readRotationVectorExponential({ x: 0, y: 0, z: 0 }, 0), {
      x: 0,
      y: 0,
      z: 0,
      w: 1,
    });
  });
});
