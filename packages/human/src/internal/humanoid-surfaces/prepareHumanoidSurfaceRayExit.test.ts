import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform } from "@automovie/interface";

import { prepareHumanoidSurfaceRayExit } from "./prepareHumanoidSurfaceRayExit";
import { prepareHumanoidSurfaceRayTools } from "./prepareHumanoidSurfaceRayTools";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
// The segment stands at (1, 0, 0); each shape sits 1 above it, so its centre is (1, 1, 0).
const FRAME: IAutoMovieRigidTransform = { position: { x: 1, y: 0, z: 0 }, rotation: IDENTITY };
const LIFTED: IAutoMovieRigidTransform = { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY };
const CENTRE = { x: 1, y: 1, z: 0 };

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `received ${actual}, expected ${expected}`);
}

describe("prepareHumanoidSurfaceRayExit", () => {
  test("leaves a sphere placed by the segment frame at its radius", () => {
    const shape: IAutoMoviePhysicalShape = { kind: "sphere", id: "s", material: "skin", transform: LIFTED, radius: 0.5 };
    near(prepareHumanoidSurfaceRayExit(FRAME, shape)(CENTRE, { x: 1, y: 0, z: 0 }), 0.5);
  });

  test("leaves a local-y capsule through its side or past its cap", () => {
    // The axis runs from (1, 0, 0) to (1, 2, 0).
    const shape: IAutoMoviePhysicalShape = { kind: "capsule", id: "c", material: "skin", transform: LIFTED, radius: 0.5, halfLength: 1 };
    const exit = prepareHumanoidSurfaceRayExit(FRAME, shape);
    near(exit(CENTRE, { x: 1, y: 0, z: 0 }), 0.5);
    near(exit(CENTRE, { x: 0, y: 1, z: 0 }), 1.5);
    near(exit(CENTRE, { x: 0, y: 0, z: -1 }), 0.5);
  });

  test("leaves an oriented box through the face its direction meets", () => {
    // The frame turns a quarter about +z: the box's local +x points to world +y and its local +y to world -x.
    const turned: IAutoMovieRigidTransform = { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } };
    const box: IAutoMoviePhysicalShape = {
      kind: "box",
      id: "b",
      material: "skin",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      halfExtents: { x: 1, y: 2, z: 3 },
    };
    const exit = prepareHumanoidSurfaceRayExit(turned, box);
    const origin = { x: 1, y: 0, z: 0 };
    near(exit(origin, { x: 1, y: 0, z: 0 }), 2);
    near(exit(origin, { x: 0, y: 1, z: 0 }), 1);
    near(exit(origin, { x: 0, y: 0, z: 1 }), 3);
  });

  test("misses a box whose slab the ray runs outside of", () => {
    const box: IAutoMoviePhysicalShape = {
      kind: "box",
      id: "b",
      material: "skin",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      halfExtents: { x: 1, y: 2, z: 3 },
    };
    assert.equal(prepareHumanoidSurfaceRayExit(FRAME, box)({ x: 1, y: 0, z: 5 }, { x: 1, y: 0, z: 0 }), -Infinity);
  });

  test("an oblique exit and a parallel side use the unexpanded box", () => {
    const box: IAutoMoviePhysicalShape = {
      kind: "box", id: "placed", material: "skin", transform: LIFTED,
      halfExtents: { x: 1, y: 2, z: 3 },
    };
    const exit = prepareHumanoidSurfaceRayExit(FRAME, box);
    near(exit(CENTRE, { x: 2 / 3, y: 2 / 3, z: 1 / 3 }), 1.5);
    // An arbitrarily small outward component would put an exact exit
    // on the starting side. The admitted line follows the parallel slab.
    assert.equal(exit({ x: 2, y: 1, z: 0 }, { x: 5e-13, y: 0, z: 1 }), 3);
    assert.equal(exit({ x: 2 + 5e-10, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }), 3);
    assert.equal(exit({ x: 2 + 2e-9, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }), -Infinity);
  });
});

for (const count of [16, 32])
  test(`Keep finite capsule side exits for nearly axial surface rays on ${count} lines`, (): void => {
    const zero = { x: 0, y: 0, z: 0 };
    const transform: IAutoMovieRigidTransform = { position: zero, rotation: IDENTITY };
    const radius: number = 0.01;
    const shape: IAutoMoviePhysicalShape = {
      kind: "capsule", id: "upright", material: "skin", transform, radius, halfLength: 0.1,
    };
    const exit = prepareHumanoidSurfaceRayExit(transform, shape);
    const tools = prepareHumanoidSurfaceRayTools(new Map([["hips", transform]]), {
      segments: [{ bone: "hips", neutral: transform, shapes: [shape] }],
    });
    near(exit(zero, { x: 0, y: 1, z: 0 }), 0.11);
    near(exit({ x: radius, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }), 0.1);
    let sides: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const x: number = 5e-7 + i * 1e-8;
      const origin = { x: radius - 2e-8, y: 0, z: 0 };
      const direction = { x, y: (i % 2 ? -1 : 1) * Math.sqrt(1 - x * x), z: 0 };
      const distance: number = exit(origin, direction);
      // At the side the x coordinate is the radius, independent of height.
      if (distance > 0 && Math.abs(distance * direction.y) < 0.1 &&
          Math.abs(origin.x + distance * direction.x - radius) <= Number.EPSILON) ++sides;
    }
    assert.equal(sides, count);
    const hit = tools.surface("hips", { x: radius - 2e-8, y: 0, z: 0 },
      { x: 5e-7, y: Math.sqrt(1 - 25e-14), z: 0 });
    near(hit.point.x, radius);
    assert.ok(Math.abs(hit.point.y - 0.04) < 1e-10);
    near(hit.normal.x, 1);
    near(hit.normal.y, 0);
    near(hit.normal.z, 0);
    near(exit(zero, { x: 0, y: -1, z: 0 }), 0.11);
  });
