import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalJointPoint } from "./preparePhysicalJointPoint";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

const PROFILE: IAutoMoviePhysicalProfile = {
  id: "arm",
  mass: 1,
  centerOfMass: { x: 0, y: 0, z: 0 },
  segments: [],
  joints: [
    {
      id: "elbow",
      parent: "upper",
      child: "lower",
      parentFrame: { position: { x: 0, y: -0.3, z: 0 }, rotation: IDENTITY },
      childFrame: { position: { x: 0, y: 0.15, z: 0 }, rotation: IDENTITY },
      axes: [],
    },
  ],
  materials: [],
  provenance: "Joint tree only.",
};

describe("preparePhysicalJointPoint", () => {
  it("places the joint anchor from the child's frame offset on its pose", () => {
    // The lower arm's origin is its solid centre at (1, 0, 0), turned a
    // quarter about Z: its local (0, 0.15, 0) anchor lies at (0.85, 0, 0).
    const point = preparePhysicalJointPoint(PROFILE, "lower")({
      lower: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } },
    });
    for (const [actual, expected] of [[point.x, 0.85], [point.y, 0], [point.z, 0]] as const)
      assert.ok(Math.abs(actual - expected) <= 1e-15, `${actual} vs ${expected}`);
  });

  it("reads a root's own origin and refuses a missing pose", () => {
    const origin = { x: 2, y: 3, z: 4 };
    assert.deepEqual(preparePhysicalJointPoint(PROFILE, "upper")({ upper: { position: origin, rotation: IDENTITY } }), origin);
    assert.throws(() => preparePhysicalJointPoint(PROFILE, "lower")({}), /missing segment lower/);
  });
});
