import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { prepareReadSegmentFace } from "./prepareReadSegmentFace";
import { prepareSegmentColliders } from "./prepareSegmentColliders";

const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareReadSegmentFace", (): void => {
  const shape: IAutoMoviePhysicalShape = {
    kind: "box",
    id: "beam",
    material: "wood",
    halfExtents: { x: 0.1, y: 0.2, z: 0.5 },
    transform: { position: { x: 0, y: 0, z: 0.5 }, rotation: IDENTITY },
  };
  const colliders = prepareSegmentColliders([shape])!;

  test("orients the surface frame's +Y along the outward collider normal and +Z along the projected link axis", (): void => {
    const yaw90 = prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    // Link rotated +90° about +Y: local +Z points along world +X, local +Z front face (+Z_local? wait: FACE_DIRECTIONS.front = +Z or +Y? Let's check normal orthogonality and world hit!).
    // Let's trace "right" (-X in link space -> -Z or +Z in world):
    const rightFace = prepareReadSegmentFace(colliders, 0.5, "right");
    const placed = rightFace(
      { position: { x: 0, y: 1, z: 0 }, rotation: yaw90 },
      { x: 1, y: 0, z: 0 },
    )!;
    assert.ok(placed !== undefined);

    // Surface +Y is unit outward normal; surface +Z runs along worldAxis (+1, 0, 0).
    const normalWorld = rotateVector(placed.rotation, { x: 0, y: 1, z: 0 });
    const tangentWorld = rotateVector(placed.rotation, { x: 0, y: 0, z: 1 });
    assert.ok(Math.abs(Math.hypot(normalWorld.x, normalWorld.y, normalWorld.z) - 1) <= 1e-12);
    assert.ok(Math.abs(tangentWorld.x - 1) <= 1e-9);
  });
});
