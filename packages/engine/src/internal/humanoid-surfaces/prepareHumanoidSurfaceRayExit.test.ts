import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanoidSurfaceRayExit } from "./prepareHumanoidSurfaceRayExit";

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
});
