import assert from "node:assert/strict";
import { test } from "vitest";

import { isSameRotation } from "./isSameRotation";

const AXES = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
] as const;

test("compares two rotations by the angle between them", (): void => {
  for (const [x, y, z] of AXES)
    for (const angle of [0, 1, Math.PI - 0.0002]) {
      const [near, far] = [turn(x, y, z, angle), turn(x, y, z, angle + 0.001)];
      assert.ok(isSameRotation(far, near, 0.002));
      assert.ok(!isSameRotation(far, near, 0.0005));
      assert.ok(isSameRotation({ x: -near.x, y: -near.y, z: -near.z, w: -near.w }, near, 1e-15));
    }
});

test("refuses a value that is no unit quaternion", (): void => {
  const half = turn(0, 1, 0, 1);
  const twice = { x: 2 * half.x, y: 2 * half.y, z: 2 * half.z, w: 2 * half.w };
  assert.ok(!isSameRotation(twice, half, 1e-6));
  assert.ok(
    !isSameRotation({ x: half.x / 2, y: half.y / 2, z: half.z / 2, w: half.w / 2 }, twice, 1e-6),
  );
  assert.ok(!isSameRotation({ ...half, x: Number.NaN }, half, 1));
  assert.ok(!isSameRotation({ x: 0, y: 0, z: 0, w: 0 }, half, 1));
  assert.ok(!isSameRotation({ x: 0, y: 0, z: 0, w: 0 }, half, 2));
  assert.ok(
    !isSameRotation(
      { x: 1.03 * half.x, y: 1.03 * half.y, z: 1.03 * half.z, w: 1.03 * half.w },
      half,
      0.05,
    ),
  );
  assert.ok(!isSameRotation(half, half, Number.POSITIVE_INFINITY));
  assert.ok(!isSameRotation(half, half, Number.NEGATIVE_INFINITY));
  assert.ok(!isSameRotation(half, half, Number.NaN));
});

function turn(
  x: number,
  y: number,
  z: number,
  angle: number,
): { x: number; y: number; z: number; w: number } {
  const sine: number = Math.sin(angle / 2);
  return { x: x * sine, y: y * sine, z: z * sine, w: Math.cos(angle / 2) };
}
