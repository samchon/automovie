import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { relativeRigidTransform } from "./relativeRigidTransform";

const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;

describe("relativeRigidTransform", (): void => {
  test("expresses a child frame in the inverse of its base rotation with unit scale", (): void => {
    const roll90 = prepareAxisAngle({ x: 0, y: 0, z: 1 })(90);
    const rel = relativeRigidTransform(
      { translation: { x: 1, y: 2, z: 3 }, rotation: roll90, scale: { x: 3, y: 3, z: 3 } },
      { translation: { x: 1, y: 4, z: 3 }, rotation: roll90, scale: { x: 1, y: 1, z: 1 } },
    );
    // Offset (0, +2, 0) rotated by -90° about +Z becomes (+2, 0, 0); same rotation gives identity!
    assert.ok(Math.abs(rel.translation.x - 2) <= 1e-12);
    assert.ok(Math.abs(rel.translation.y) <= 1e-12);
    assert.ok(Math.abs(rel.translation.z) <= 1e-12);
    assert.ok(Math.abs(rel.rotation.w - 1) <= 1e-12);
    assert.deepEqual(rel.scale, { x: 1, y: 1, z: 1 });
  });
});
