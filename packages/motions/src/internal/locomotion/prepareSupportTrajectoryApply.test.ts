import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { SupportTrajectoryWrite } from "./SupportTrajectoryWrite";
import { prepareSupportTrajectoryApply } from "./prepareSupportTrajectoryApply";

const POSTURE: IAutoMovieMotionHumanPosture = { root: { x: 0, y: 1, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} };

function raise(posture: IAutoMovieMotionHumanPosture, ratio: number): IAutoMovieMotionHumanPosture {
  return { ...posture, root: { ...posture.root, y: posture.root.y + ratio } };
}

function turn(posture: IAutoMovieMotionHumanPosture, ratio: number): IAutoMovieMotionHumanPosture {
  return { ...posture, yaw: posture.yaw + 10 * ratio + posture.root.y };
}

test("applies the writes in order at the same ratio", () => {
  const apply: SupportTrajectoryWrite = prepareSupportTrajectoryApply([raise, turn]);
  const written: IAutoMovieMotionHumanPosture = apply(POSTURE, 0.5);
  assert.equal(written.root.y, 1.5);
  // The turn reads the height the raise already wrote.
  assert.equal(written.yaw, 6.5);
});

test("keeps the posture without writes", () => {
  assert.equal(prepareSupportTrajectoryApply(undefined)(POSTURE, 0.5), POSTURE);
  assert.equal(prepareSupportTrajectoryApply([])(POSTURE, 0.5), POSTURE);
});
