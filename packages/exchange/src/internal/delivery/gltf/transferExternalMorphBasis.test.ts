import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { conjugateJointRotationFrame } from "./conjugateJointRotationFrame";
import { transferExternalMorphBasis } from "./transferExternalMorphBasis";

test("transferExternalMorphBasis solves exact regularized cross-basis mapping via geometry Cholesky", (): void => {
  // 4-row target basis T (4x2) and source basis S = T * M_true where M_true = [[2, -1], [0.5, 3]].
  const target = Float64Array.from([
    1, 0,
    0, 1,
    1, 1,
    1, -1,
  ]);
  const source = Float64Array.from([
    2, -1,
    0.5, 3,
    2.5, 2,
    1.5, -4,
  ]);
  const solved: Float64Array | null = transferExternalMorphBasis({
    source,
    target,
    rows: 4,
    sourceCols: 2,
    targetCols: 2,
    lambda: 1e-12,
  });
  assert.ok(solved !== null);
  assert.ok(Math.abs(solved[0]! - 2) < 1e-9);
  assert.ok(Math.abs(solved[1]! - -1) < 1e-9);
  assert.ok(Math.abs(solved[2]! - 0.5) < 1e-9);
  assert.ok(Math.abs(solved[3]! - 3) < 1e-9);
});

test("conjugateJointRotationFrame matches AutoMovieGeometryQuaternion conjugateAxisAngle/unconjugateAxisAngle", (): void => {
  // 90-degree rotation about +Z: B = [[0, -1, 0], [1, 0, 0], [0, 0, 1]], q = (0, 0, sin(pi/4), cos(pi/4)).
  const basisMatrix: number[] = [0, -1, 0, 1, 0, 0, 0, 0, 1];
  const basisQuat = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
  const boneAxisAngle = { x: 0.3, y: -0.7, z: 1.1 };

  const worldFromMatrix = conjugateJointRotationFrame(
    basisMatrix,
    boneAxisAngle,
    "boneToWorld",
  );
  const worldFromQuat = AutoMovieGeometryQuaternion.conjugateAxisAngle(
    basisQuat,
    boneAxisAngle,
  );
  assert.ok(Math.abs(worldFromMatrix.x - worldFromQuat.x) < 1e-12);
  assert.ok(Math.abs(worldFromMatrix.y - worldFromQuat.y) < 1e-12);
  assert.ok(Math.abs(worldFromMatrix.z - worldFromQuat.z) < 1e-12);

  const backFromQuat = AutoMovieGeometryQuaternion.unconjugateAxisAngle(
    basisQuat,
    worldFromQuat,
  );
  assert.ok(Math.abs(backFromQuat.x - boneAxisAngle.x) < 1e-12);
  assert.ok(Math.abs(backFromQuat.y - boneAxisAngle.y) < 1e-12);
  assert.ok(Math.abs(backFromQuat.z - boneAxisAngle.z) < 1e-12);
});
