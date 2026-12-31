import type { IAutoMovieEnvironmentGroundGeometry } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySurfaceGroundOperations,
} from "../../index";

const BOUNDARY = [
  { x: 0, z: 0 },
  { x: 4, z: 0 },
  { x: 4, z: 2 },
  { x: 0, z: 2 },
] as const;

describe("AutoMovieGeometrySurfaceGroundOperations.flatGroundPatch", (): void => {
  test("computes centered frame, tilted normal, and projected 2D patch for constant and sloped grounds", (): void => {
    const level: IAutoMovieEnvironmentGroundGeometry = {
      kind: "ground",
      spaceId: "yard",
      surfaceId: "floor",
      key: "floor",
      rule: { kind: "constant", value: 1.5 },
      boundary: BOUNDARY,
      holes: [],
    };
    const levelPatch = AutoMovieGeometrySurfaceGroundOperations.flatGroundPatch(level);
    assert.ok(levelPatch !== null);
    assert.deepEqual(levelPatch.frame.position, { x: 2, y: 1.5, z: 1 });
    assert.equal(levelPatch.surface.type, "patch");
    assert.equal(levelPatch.surface.outline.length, 4);

    // Ramp rising at slopeX = 0.75 (3-4-5 slope: edge length along X grows from 4 m to 5 m).
    const ramp: IAutoMovieEnvironmentGroundGeometry = {
      ...level,
      surfaceId: "ramp",
      key: "ramp",
      rule: { kind: "plane", originHeight: 1, slopeX: 0.75, slopeZ: 0 },
    };
    const rampPatch = AutoMovieGeometrySurfaceGroundOperations.flatGroundPatch(ramp);
    assert.ok(rampPatch !== null);
    // Midpoint (x=2, z=1): height = 1 + 0.75 * 2 = 2.5.
    assert.ok(Math.abs(rampPatch.frame.position.y - 2.5) < 1e-12);
    const normal = AutoMovieGeometryQuaternion.rotateVector(
      rampPatch.frame.rotation,
      { x: 0, y: 1, z: 0 },
    );
    // Unit normal of (-0.75, 1, 0) is (-0.6, 0.8, 0).
    assert.ok(Math.abs(normal.x + 0.6) < 1e-12 && Math.abs(normal.y - 0.8) < 1e-12);
    const dx: number =
      rampPatch.surface.outline[1]!.x - rampPatch.surface.outline[0]!.x;
    const dz: number =
      rampPatch.surface.outline[1]!.z - rampPatch.surface.outline[0]!.z;
    assert.ok(Math.abs(Math.hypot(dx, dz) - 5) < 1e-12);
  });

  test("returns null for grounds with holes", (): void => {
    const holed: IAutoMovieEnvironmentGroundGeometry = {
      kind: "ground",
      spaceId: "yard",
      surfaceId: "pit",
      key: "pit",
      rule: { kind: "constant", value: 0 },
      boundary: BOUNDARY,
      holes: [
        [
          { x: 1, z: 0.5 },
          { x: 2, z: 0.5 },
          { x: 2, z: 1.5 },
          { x: 1, z: 1.5 },
        ],
      ],
    };
    assert.equal(AutoMovieGeometrySurfaceGroundOperations.flatGroundPatch(holed), null);
  });
});
