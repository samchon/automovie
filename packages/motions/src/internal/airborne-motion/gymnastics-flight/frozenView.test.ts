import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { frozenView } from "./frozenView";

const POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 1.8, z: 0 },
  yaw: 20,
  pitch: -90,
  roll: 0,
  joints: { spine: [40, 0, 0], head: [5, 0, 0] },
  limbs: { leftArm: { point: { x: 0, y: 2, z: 0.3 }, bend: { x: 0, y: -1, z: 0 } } },
};

test("reads the resolved joints back as direct angles, unset ones at zero, with no goals", () => {
  const frozen: IAutoMovieMotionHumanPosture = frozenView(POSTURE, {
    skeleton: "human",
    root: null,
    joints: [
      { bone: "spine", flexion: 38, abduction: 1, twist: null },
      { bone: "leftUpperArm", flexion: null, abduction: 70, twist: -10 },
    ],
  });
  assert.deepEqual(frozen, {
    root: POSTURE.root,
    yaw: 20,
    pitch: -90,
    roll: 0,
    joints: { spine: [38, 1, 0], leftUpperArm: [0, 70, -10] },
    limbs: {},
  });
});
