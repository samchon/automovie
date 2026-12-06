import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanFoot, IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { mirrorHumanPlacement } from "./mirrorHumanPlacement";

/** A turn of `angle` radians about the vertical. */
function yaw(angle: number): IAutoMovieQuaternion {
  return { x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) };
}

/** Whether two rotations are the same turn (either sign). */
function sameTurn(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): boolean {
  return Math.abs(Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w) - 1) < 1e-12;
}

test("reflects a foot across the vertical plane through the centre along the facing", () => {
  // Facing +z: the plane is x = centre.x, so x flips and a toe-out yaw turns in.
  const foot: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: { x: 0.6, y: 0.08, z: 1.3 },
    rotation: yaw(0.3),
  };
  const mirrored = mirrorHumanPlacement(foot, { x: 0.5, y: 0, z: 1 }, { x: 0, y: 0, z: 1 });
  assert.ok(Math.abs(mirrored.ankle.x - 0.4) < 1e-12);
  assert.equal(mirrored.ankle.y, 0.08);
  assert.equal(mirrored.ankle.z, 1.3);
  assert.ok(sameTurn(mirrored.rotation, yaw(-0.3)));
  // Facing +x: the plane is z = centre.z.
  const across = mirrorHumanPlacement(foot, { x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 });
  assert.ok(Math.abs(across.ankle.z - 0.7) < 1e-12);
  assert.ok(Math.abs(across.ankle.x - 0.6) < 1e-12);
});

test("is its own inverse and keeps the rotation a unit quaternion", () => {
  const facing = { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 };
  const centre = { x: 0.2, y: 0, z: -0.4 };
  const foot: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: { x: 0.31, y: 0.07, z: 0.12 },
    rotation: AutoMovieEngineQuaternion.normalize({ x: 0.1, y: 0.4, z: -0.2, w: 0.9 }),
  };
  const once = mirrorHumanPlacement(foot, centre, facing);
  const twice = mirrorHumanPlacement(once, centre, facing);
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(twice.ankle[axis] - foot.ankle[axis]) < 1e-12, axis);
  assert.ok(sameTurn(twice.rotation, foot.rotation));
  const r: IAutoMovieQuaternion = once.rotation;
  assert.ok(Math.abs(r.x * r.x + r.y * r.y + r.z * r.z + r.w * r.w - 1) < 1e-12);
});
