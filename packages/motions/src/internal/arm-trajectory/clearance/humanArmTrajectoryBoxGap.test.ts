import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanArmTrajectoryBoxGap } from "./humanArmTrajectoryBoxGap";

const UNIT = { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } };

describe("humanArmTrajectoryBoxGap", () => {
  test("is the widest axis gap between separated boxes, less the rounding slack", () => {
    const b = { min: { x: 3, y: 0.5, z: 0 }, max: { x: 4, y: 2, z: 1 } };
    assert.equal(humanArmTrajectoryBoxGap(UNIT, b), 3 - 1 - 1e-9 * 3);
  });

  test("is symmetric in its boxes", () => {
    const b = { min: { x: -2, y: 4, z: 0 }, max: { x: -1.5, y: 5, z: 0.5 } };
    assert.equal(humanArmTrajectoryBoxGap(UNIT, b), humanArmTrajectoryBoxGap(b, UNIT));
  });

  test("is negative for overlapping boxes, the least overlap the deepest axis gives", () => {
    const b = { min: { x: 0.5, y: 0.9, z: 0.2 }, max: { x: 2, y: 2, z: 0.8 } };
    assert.ok(Math.abs(humanArmTrajectoryBoxGap(UNIT, b) - -0.1) < 1e-8);
  });
});
