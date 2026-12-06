import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readNativePhysicalGeometryMinimumY } from "./readNativePhysicalGeometryMinimumY";

describe("readNativePhysicalGeometryMinimumY", () => {
  test("reads the lowest point of a placed box", () => {
    const crate: IAutoMoviePreparePhysicalGeometry.ICollider = {
      body: "crate",
      bone: "root",
      shape: {
        kind: "box",
        id: "body",
        halfExtents: { x: 0.5, y: 0.25, z: 0.5 },
        material: "wood",
        transform: {
          position: { x: 0, y: 0.5, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      pose: {
        position: { x: 3, y: 1, z: -2 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    // Pose 1 plus local 0.5 less the half height 0.25.
    assert.equal(readNativePhysicalGeometryMinimumY(crate), 1.25);
  });
});
