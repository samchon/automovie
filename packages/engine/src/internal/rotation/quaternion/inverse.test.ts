import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { inverse } from "./inverse";

describe("inverse", () => {
  test("conjugates a unit quaternion", () => {
    // The squared length of (1/2, 1/2, 1/2, 1/2) is exactly one.
    assert.deepEqual(inverse({ x: 0.5, y: 0.5, z: 0.5, w: 0.5 }), {
      x: -0.5,
      y: -0.5,
      z: -0.5,
      w: 0.5,
    });
  });

  test("normalizes the conjugate of a scaled rotation", () => {
    // (0, 0, 1, 1) is a quarter turn about +Z at length sqrt 2.
    const q = inverse({ x: 0, y: 0, z: 1, w: 1 });
    // 1 / sqrt 2 rounds once more than the constant, so allow one ulp of one.
    assert.ok(Math.abs(q.z + Math.SQRT1_2) <= Number.EPSILON, `${q.z}`);
    assert.ok(Math.abs(q.w - Math.SQRT1_2) <= Number.EPSILON, `${q.w}`);
  });
});
