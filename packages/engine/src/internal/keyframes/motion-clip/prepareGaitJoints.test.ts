import type { IAutoMovieGaitLimb } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareGaitJoints } from "./prepareGaitJoints";

// Linear halves over a 2 s cycle: stance sweeps +amplitude to -amplitude over
// the first half of the turn, swing returns over the second.
const LEFT: IAutoMovieGaitLimb = { bone: "leftUpperLeg", phase: 0, duty: 0.5, amplitude: 10 };
const RIGHT: IAutoMovieGaitLimb = { bone: "rightUpperLeg", phase: 0.5, duty: 0.5, amplitude: 10 };
const SWAY: IAutoMovieGaitLimb = { bone: "leftUpperLeg", axis: "abduction", phase: 0.25, duty: 0.5, amplitude: 4 };
const TWIST: IAutoMovieGaitLimb = { bone: "spine", axis: "twist", phase: 0, duty: 0.5, amplitude: 3 };

describe("prepareGaitJoints", () => {
  test("reads no joints for a gait without rows", () => {
    assert.deepEqual(prepareGaitJoints([], 2)(0.7), []);
  });

  test("merges one bone's rows into one joint in first-entry order and leaves unset axes null", () => {
    const joints = prepareGaitJoints([LEFT, RIGHT, SWAY, TWIST], 2);
    // t = 0: LEFT opens stance (+10), RIGHT opens swing (-10), SWAY sits mid-stance (0).
    assert.deepEqual(joints(0), [
      { bone: "leftUpperLeg", flexion: 10, abduction: 0, twist: null },
      { bone: "rightUpperLeg", flexion: -10, abduction: null, twist: null },
      { bone: "spine", flexion: null, abduction: null, twist: 3 },
    ]);
    // t = 0.5 s is a quarter turn: LEFT mid-stance, RIGHT mid-swing, SWAY opens swing.
    assert.deepEqual(joints(0.5), [
      { bone: "leftUpperLeg", flexion: 0, abduction: -4, twist: null },
      { bone: "rightUpperLeg", flexion: 0, abduction: null, twist: null },
      { bone: "spine", flexion: null, abduction: null, twist: 0 },
    ]);
  });

  test("writes an omitted axis to flexion", () => {
    const joints = prepareGaitJoints([{ ...LEFT, axis: "flexion" }], 2);
    assert.deepEqual(joints(0), prepareGaitJoints([LEFT], 2)(0));
  });
});
