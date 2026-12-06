import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { projectNativePhysicalGeometry } from "./projectNativePhysicalGeometry";

const BALL: IAutoMoviePreparePhysicalGeometry.ICollider = {
  body: "ball",
  bone: "root",
  shape: {
    kind: "sphere",
    id: "surface",
    radius: 0.5,
    material: "solid",
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  },
  pose: {
    position: { x: 1, y: 2, z: 3 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

describe("projectNativePhysicalGeometry", () => {
  test("returns the nearest surface point of the placed shape", () => {
    assert.deepEqual(projectNativePhysicalGeometry(BALL, { x: 1, y: 6, z: 3 }), {
      x: 1,
      y: 2.5,
      z: 3,
    });
  });

  test("returns a fresh point the caller may change", () => {
    const point = { x: 5, y: 2, z: 3 };
    const projected = projectNativePhysicalGeometry(BALL, point);
    assert.deepEqual(projected, { x: 1.5, y: 2, z: 3 });
    assert.notEqual(projected, point);
  });
});
