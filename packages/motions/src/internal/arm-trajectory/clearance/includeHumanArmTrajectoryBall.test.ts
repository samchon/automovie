import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { includeHumanArmTrajectoryBall } from "./includeHumanArmTrajectoryBall";

describe("includeHumanArmTrajectoryBall", () => {
  test("grows the box to the ball's bounding cube on every axis", () => {
    const box = { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } };
    includeHumanArmTrajectoryBall(box, { x: 1.2, y: 0.5, z: -0.1 }, 0.2);
    assert.deepStrictEqual(box, { min: { x: 0, y: 0, z: -0.1 - 0.2 }, max: { x: 1.2 + 0.2, y: 1, z: 1 } });
  });

  test("leaves a box that already holds the ball unchanged", () => {
    const box = { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } };
    includeHumanArmTrajectoryBall(box, { x: 0, y: 0, z: 0 }, 0.5);
    assert.deepStrictEqual(box, { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } });
  });
});
