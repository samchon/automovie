import type { IAutoMoviePose } from "@automovie/interface";

import { exerciseKeyShown } from "./exerciseKeyShown";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("reads every displayed joint with an absent axis as zero and no tilt of its own", () => {
  const pose: IAutoMoviePose = {
    skeleton: "humanoid",
    root: null,
    joints: [
      { bone: "leftLowerArm", flexion: 80, abduction: null, twist: null },
      { bone: "spine", flexion: 5, abduction: -3, twist: 2 },
      { bone: "rightUpperLeg", flexion: null, abduction: 12, twist: null },
    ],
  };
  assert.deepEqual(exerciseKeyShown(pose), {
    pitch: 0,
    roll: 0,
    yaw: 0,
    lift: 0,
    joints: {
      leftLowerArm: [80, 0, 0],
      spine: [5, -3, 2],
      rightUpperLeg: [0, 12, 0],
    },
  });
});

test("keys no joint for a pose that shows none", () => {
  assert.deepEqual(
    exerciseKeyShown({ skeleton: "humanoid", root: null, joints: [] }).joints,
    {},
  );
});
