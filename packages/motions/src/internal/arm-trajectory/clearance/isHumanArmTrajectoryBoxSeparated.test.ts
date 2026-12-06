import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { isHumanArmTrajectoryBoxSeparated } from "./isHumanArmTrajectoryBoxSeparated";

describe("isHumanArmTrajectoryBoxSeparated", () => {
  test("measures the gap from an upper bound to a lower bound, less a relative rounding slack", () => {
    assert.equal(isHumanArmTrajectoryBoxSeparated(2, 1), 1 - 1e-9 * 2);
    assert.equal(isHumanArmTrajectoryBoxSeparated(0.5, 0.25), 0.25 - 1e-9);
  });

  test("reads touching bounds as overlapping by the slack, so they are never called separated", () => {
    assert.ok(isHumanArmTrajectoryBoxSeparated(3, 3) < 0);
    assert.ok(isHumanArmTrajectoryBoxSeparated(0, 0) < 0);
  });

  test("is negative for overlapping bounds", () => {
    assert.equal(isHumanArmTrajectoryBoxSeparated(1, 2), -1 - 2e-9);
  });
});
