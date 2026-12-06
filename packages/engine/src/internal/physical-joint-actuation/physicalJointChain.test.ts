import type { IAutoMoviePhysicalJoint, IAutoMoviePhysicalProfile } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalJointChain } from "./physicalJointChain";

const ORIGIN = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("physicalJointChain", () => {
  it("reads the actuated path from below the root down to the bone", () => {
    const profile: IAutoMoviePhysicalProfile = {
      id: "leg",
      mass: 1,
      centerOfMass: { x: 0, y: 0, z: 0 },
      segments: [],
      joints: [joint("hips", "thigh"), joint("thigh", "shin"), joint("shin", "foot"), joint("hips", "spine")],
      materials: [],
      provenance: "Joint tree only.",
    };
    assert.deepEqual(physicalJointChain(profile, "foot"), ["thigh", "shin", "foot"]);
    assert.deepEqual(physicalJointChain(profile, "spine"), ["spine"]);
  });
});

function joint(parent: string, child: string): IAutoMoviePhysicalJoint {
  return { id: child, parent, child, parentFrame: ORIGIN, childFrame: ORIGIN, axes: [] };
}
