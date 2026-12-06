import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

import { exerciseKeyPosed } from "./exerciseKeyPosed";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("turns the key by the entry heading at the origin with no limb goals", () => {
  const key: IAutoMovieMotionHumanExerciseKey.IKey = {
    pitch: 15,
    roll: -4,
    yaw: 10,
    lift: 0.2,
    joints: { leftLowerLeg: [60, 0, 0] },
  };
  const posed = exerciseKeyPosed(key, 90);
  assert.deepEqual(posed, {
    root: { x: 0, y: 0, z: 0 },
    yaw: 100,
    pitch: 15,
    roll: -4,
    joints: { leftLowerLeg: [60, 0, 0] },
    limbs: {},
  });
  // The lift is not applied here: the caller places the root.
  assert.equal(posed.root.y, 0);
});
