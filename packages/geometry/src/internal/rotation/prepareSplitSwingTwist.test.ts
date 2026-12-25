import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { prepareSplitSwingTwist } from "./prepareSplitSwingTwist";
import { multiply, normalize } from "./quaternion";

const near = (q: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void => {
  for (const key of ["x", "y", "z", "w"] as const)
    assert.ok(Math.abs(q[key] - expected[key]) <= 1e-15, `${key}: ${q[key]}`);
};

describe("prepareSplitSwingTwist", () => {
  const split = prepareSplitSwingTwist({ x: 0, y: 0, z: 5 });

  test("splits a rotation about the axis into pure twist", () => {
    const quarterZ = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const result = split(quarterZ);
    near(result.twist, quarterZ);
    near(result.swing, { x: 0, y: 0, z: 0, w: 1 });
  });

  test("splits a mixed rotation into a perpendicular swing after the twist", () => {
    // (1/2, 1/2, 1/2, 1/2) twists a quarter turn about +Z; the rest,
    // q * conj(twist) = (0, sqrt 1/2, 0, sqrt 1/2), swings about +Y.
    const result = split({ x: 0.5, y: 0.5, z: 0.5, w: 0.5 });
    near(result.twist, { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 });
    near(result.swing, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 });
  });

  test("returns a copied swing and no twist for a perpendicular half turn", () => {
    const halfX = { x: 1, y: 0, z: 0, w: 0 };
    const result = split(halfX);
    assert.deepEqual(result, { swing: halfX, twist: { x: 0, y: 0, z: 0, w: 1 } });
    assert.notEqual(result.swing, halfX);
  });

  test("gives back 10,000 rotations from their parts, and both signs of one alike", () => {
    // The generator of Lehmer with the factor of Park and Miller. Every run draws the same numbers.
    let state: number = 1;
    const draw = (): number => (state = (state * 48271) % 2147483647) / 2147483647 - 0.5;
    for (let index: number = 0; index < 10_000; ++index) {
      const { x, y, z, w } = normalize({ x: draw(), y: draw(), z: draw(), w: draw() });
      for (const q of [{ x, y, z, w }, { x: -x, y: -y, z: -z, w: -w }]) {
        const { swing, twist } = split(q);
        const whole = multiply(swing, twist);
        const side: number = Math.sign(whole.x * x + whole.y * y + whole.z * z + whole.w * w);
        const miss: number = Math.hypot(whole.x - side * x, whole.y - side * y, whole.z - side * z, whole.w - side * w);
        assert.ok(miss < 1e-12, `${index}: ${miss}`);
        assert.ok(Math.abs(swing.z) < 1e-12 && Math.hypot(twist.x, twist.y) === 0, `${index}`);
      }
    }
  });
});
