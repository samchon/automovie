import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { HumanColliderCorners } from "./HumanColliderCorners";

const ORIGIN = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
} as const;

describe("HumanColliderCorners", () => {
  test("returns 8 signed box corners, 6 sphere poles/equators, and 14 capsule poles/rings", () => {
    const box: IAutoMoviePhysicalShape = {
      id: "b",
      kind: "box",
      material: "rigid",
      halfExtents: { x: 0.1, y: 0.2, z: 0.3 },
      transform: ORIGIN,
    };
    const boxCorners = HumanColliderCorners(box);
    assert.equal(boxCorners.length, 8);
    assert.ok(
      boxCorners.every(
        (p): boolean =>
          Math.abs(p.x) === 0.1 && Math.abs(p.y) === 0.2 && Math.abs(p.z) === 0.3,
      ),
    );
    assert.equal(new Set(boxCorners.map((p): string => `${p.x},${p.y},${p.z}`)).size, 8);

    const sphere: IAutoMoviePhysicalShape = {
      id: "s",
      kind: "sphere",
      material: "flesh",
      radius: 0.05,
      transform: ORIGIN,
    };
    const sphereProbes = HumanColliderCorners(sphere);
    assert.equal(sphereProbes.length, 6);
    assert.ok(
      sphereProbes.every(
        (p): boolean => Math.abs(Math.hypot(p.x, p.y, p.z) - 0.05) <= 1e-12,
      ),
    );

    const capsule: IAutoMoviePhysicalShape = {
      id: "c",
      kind: "capsule",
      material: "flesh",
      radius: 0.04,
      halfLength: 0.1,
      transform: ORIGIN,
    };
    const capsuleProbes = HumanColliderCorners(capsule);
    // 2 poles at y = +-(halfLength + radius) + 3 rings of 4 points each = 14.
    assert.equal(capsuleProbes.length, 14);
    assert.equal(Math.max(...capsuleProbes.map((p): number => p.y)), 0.14);
    assert.equal(Math.min(...capsuleProbes.map((p): number => p.y)), -0.14);
  });

  /** The probes as sorted strings, for a set comparison. */
  function set(points: readonly { x: number; y: number; z: number }[]): string[] {
    return points.map((p): string => `${p.x},${p.y},${p.z}`).sort();
  }

  test("collapses a capsule of no half length onto its sphere's six probes", () => {
    // Dyadic coordinates: the coincident probes are exactly equal in binary64.
    assert.deepEqual(
      set(
        HumanColliderCorners({
          id: "c",
          kind: "capsule",
          material: "skin",
          radius: 0.125,
          halfLength: 0,
          transform: ORIGIN,
        }),
      ),
      set([
        { x: 0, y: 0.125, z: 0 },
        { x: 0, y: -0.125, z: 0 },
        { x: 0.125, y: 0, z: 0 },
        { x: -0.125, y: 0, z: 0 },
        { x: 0, y: 0, z: 0.125 },
        { x: 0, y: 0, z: -0.125 },
      ]),
    );
  });

  test("probes a hull at its vertices", () => {
    const tetrahedron = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    assert.deepEqual(
      set(
        HumanColliderCorners({
          id: "h",
          kind: "hull",
          material: "skin",
          points: tetrahedron,
          transform: ORIGIN,
        }),
      ),
      set(tetrahedron),
    );
  });
});
