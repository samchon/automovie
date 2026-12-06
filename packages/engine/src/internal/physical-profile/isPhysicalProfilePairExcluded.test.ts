import type { IAutoMoviePhysicalJoint, IAutoMoviePhysicalProfile } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { isPhysicalProfilePairExcluded } from "./isPhysicalProfilePairExcluded";

const ORIGIN = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("isPhysicalProfilePairExcluded", () => {
  it("excludes the same owner, direct joint neighbours and declared pairs in either order", () => {
    const profile: IAutoMoviePhysicalProfile = {
      id: "chain",
      mass: 1,
      centerOfMass: { x: 0, y: 0, z: 0 },
      segments: [],
      joints: [joint("root", "carrier"), joint("carrier", "tip")],
      collisionExclusions: [{ a: "root", b: "tip", reason: "Overlapping pivot solids." }],
      materials: [],
      provenance: "Joint tree only.",
    };
    for (const [a, b, expected] of [
      ["root", "root", true],
      ["root", "carrier", true],
      ["tip", "carrier", true],
      ["tip", "root", true],
      ["root", "other", false],
    ] as const)
      assert.equal(isPhysicalProfilePairExcluded(profile, a, b), expected, `${a} ${b}`);
    assert.equal(isPhysicalProfilePairExcluded({ ...profile, collisionExclusions: undefined }, "root", "tip"), false);
  });
});

function joint(parent: string, child: string): IAutoMoviePhysicalJoint {
  return { id: child, parent, child, parentFrame: ORIGIN, childFrame: ORIGIN, axes: [] };
}
