import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { emptyHumanArmTrajectoryBox } from "./emptyHumanArmTrajectoryBox";
import { includeHumanArmTrajectoryBall } from "./includeHumanArmTrajectoryBall";

describe("emptyHumanArmTrajectoryBox", () => {
  test("is the identity of inclusion: the first ball included is the whole box", () => {
    const box = emptyHumanArmTrajectoryBox();
    includeHumanArmTrajectoryBall(box, { x: 1, y: -2, z: 3 }, 0.5);
    assert.deepStrictEqual(box, { min: { x: 0.5, y: -2.5, z: 2.5 }, max: { x: 1.5, y: -1.5, z: 3.5 } });
  });

  test("returns a fresh record each call", () => {
    const a = emptyHumanArmTrajectoryBox();
    includeHumanArmTrajectoryBall(a, { x: 0, y: 0, z: 0 }, 1);
    assert.equal(emptyHumanArmTrajectoryBox().min.x, Infinity);
  });
});
