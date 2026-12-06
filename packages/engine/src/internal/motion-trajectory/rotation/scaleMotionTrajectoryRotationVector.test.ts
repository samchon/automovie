import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { scaleMotionTrajectoryRotationVector } from "./scaleMotionTrajectoryRotationVector";

describe("scaleMotionTrajectoryRotationVector", (): void => {
  test("scales each component", (): void => {
    assert.deepEqual(scaleMotionTrajectoryRotationVector({ x: 1, y: -2, z: 0.5 }, 4), {
      x: 4,
      y: -8,
      z: 2,
    });
  });

  test("keeps an absent orientation block absent", (): void => {
    assert.equal(scaleMotionTrajectoryRotationVector(undefined, 4), undefined);
  });
});
