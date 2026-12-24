import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { admitRigidTransform } from "./admitRigidTransform";

const transform = (rotation: { x: number; y: number; z: number; w: number }, scale = { x: 1, y: 1, z: 1 }) => ({
  translation: { x: 1, y: 2, z: 3 },
  rotation,
  scale,
});

describe("admitRigidTransform", (): void => {
  test("normalizes the rotation and copies the translation", (): void => {
    const raw = transform({ x: 0, y: 0, z: 0, w: 2 });
    const admitted = admitRigidTransform(raw);
    assert.deepEqual(admitted, { translation: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } });
    assert.notEqual(admitted.translation, raw.translation);
  });

  test("gives back one for the scale that composed frames leave", (): void => {
    const admitted = admitRigidTransform(transform({ x: 0, y: 0, z: 0, w: 1 }, { x: 1 + 2 ** -52, y: 1 - 2 ** -53, z: 1 }));
    assert.deepEqual(admitted.scale, { x: 1, y: 1, z: 1 });
  });

  test("refuses a non-unit scale", (): void => {
    assert.throws((): unknown => admitRigidTransform(transform({ x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: -1, z: 1 })), /unit scale/);
  });

  test("refuses the zero quaternion", (): void => {
    assert.throws((): unknown => admitRigidTransform(transform({ x: 0, y: -0, z: 0, w: 0 })), /nonzero quaternion/);
  });
});
