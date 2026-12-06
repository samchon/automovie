import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalJointRelativeRotation } from "./preparePhysicalJointRelativeRotation";

describe("preparePhysicalJointRelativeRotation", () => {
  it("reads the child frame's rotation in the parent frame", () => {
    // Parent turned 30° about Z with a 20° Z frame, child turned 80° about Z
    // with a 10° Z frame: the relative turn is (80 + 10) - (30 + 20) = 40°.
    const read = preparePhysicalJointRelativeRotation({
      id: "hinge",
      parent: "upper",
      child: "lower",
      parentFrame: { position: { x: 0, y: 0, z: 0 }, rotation: aboutZ(20) },
      childFrame: { position: { x: 1, y: 0, z: 0 }, rotation: aboutZ(10) },
      axes: [],
    });
    const q = read({
      upper: { position: { x: 0, y: 0, z: 0 }, rotation: aboutZ(30) },
      lower: { position: { x: 5, y: 0, z: 0 }, rotation: aboutZ(80) },
    });
    const expected = aboutZ(40);
    for (const key of ["x", "y", "z", "w"] as const)
      assert.ok(Math.abs(q[key] - expected[key]) <= 1e-14, `${key}: ${q[key]} vs ${expected[key]}`);
  });
});

function aboutZ(degrees: number): IAutoMovieQuaternion {
  const half = (degrees * Math.PI) / 360;
  return { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) };
}
