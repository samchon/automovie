import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalShapeNormal } from "./preparePhysicalShapeNormal";

describe("preparePhysicalShapeNormal", () => {
  it("borrows the fallback only where the sphere has no radial direction", () => {
    const normal = preparePhysicalShapeNormal({
      id: "sphere",
      kind: "sphere",
      material: "solid",
      transform: POSE,
      radius: 0.5,
    })(POSE);
    const fallback: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    assert.equal(normal(POSE.position, fallback), fallback);
    assert.deepEqual(normal({ x: 0, y: 0.5, z: 0 }, fallback), {
      x: 0,
      y: 1,
      z: 0,
    });
  });

  it("balances the two incident box faces on their shared edge", () => {
    const normal = preparePhysicalShapeNormal({
      id: "box",
      kind: "box",
      material: "solid",
      transform: POSE,
      halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
    })(POSE);
    const actual: IAutoMovieVector3 = normal(
      { x: 0.5, y: 0.5, z: 0 },
      { x: 0, y: 0, z: 1 },
    );
    assert(Math.abs(actual.x - Math.SQRT1_2) < 1e-15);
    assert(Math.abs(actual.y - Math.SQRT1_2) < 1e-15);
    assert.equal(actual.z, 0);
  });
});

const POSE: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
