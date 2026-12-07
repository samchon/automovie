import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IHumanColliderBoundResult } from "./IHumanColliderBoundResult";
import { HumanColliderBound } from "./HumanColliderBound";

describe("HumanColliderBound", () => {
  const base = {
    id: "shape",
    material: "skin",
    transform: {
      position: { x: 5, y: 5, z: 5 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  // Every primitive is bounded about its own origin, not its placed position.
  function about(bound: IHumanColliderBoundResult, radius: number): void {
    assert.deepEqual(bound.centre, { x: 0, y: 0, z: 0 });
    assert.ok(Math.abs(bound.radius - radius) < 1e-12, `${bound.radius}`);
  }

  test("bounds a sphere by its radius", () => {
    about(HumanColliderBound({ ...base, kind: "sphere", radius: 0.1 }), 0.1);
  });

  test("bounds a capsule by its half length and radius", () => {
    about(
      HumanColliderBound({ ...base, kind: "capsule", radius: 0.05, halfLength: 0.2 }),
      0.25,
    );
  });

  test("bounds a box by its half diagonal", () => {
    about(
      HumanColliderBound({
        ...base,
        kind: "box",
        halfExtents: { x: 0.3, y: 0.4, z: 1.2 },
      }),
      1.3,
    );
  });

  test("bounds a hull about its vertex mean by its farthest vertex", () => {
    // The corner tetrahedron of edge 0.2: mean (0.05, 0.05, 0.05), farthest
    // vertex (0.2, 0, 0) at √(0.15² + 0.05² + 0.05²) = √0.0275.
    const hull: IHumanColliderBoundResult = HumanColliderBound({
      ...base,
      kind: "hull",
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 0.2, y: 0, z: 0 },
        { x: 0, y: 0.2, z: 0 },
        { x: 0, y: 0, z: 0.2 },
      ],
    });
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(Math.abs(hull.centre[axis] - 0.05) < 1e-12, axis);
    assert.ok(Math.abs(hull.radius - Math.sqrt(0.0275)) < 1e-12);
  });
});
