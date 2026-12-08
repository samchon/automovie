import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

import { exerciseKeyMirror } from "./exerciseKeyMirror";


const KEY: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: 20,
  roll: 5,
  yaw: -30,
  lift: 0.1,
  joints: {
    leftUpperArm: [90, 15, 10],
    rightLowerLeg: [45, 0, 0],
    spine: [10, 8, -6],
  },
};

test("swaps the sides and negates the midline's abduction and twist", () => {
  assert.deepEqual(exerciseKeyMirror(KEY), {
    pitch: 20,
    roll: -5,
    yaw: 30,
    lift: 0.1,
    joints: {
      rightUpperArm: [90, 15, 10],
      leftLowerLeg: [45, 0, 0],
      spine: [10, -8, 6],
    },
  });
});

test("returns the original key when mirrored twice", () => {
  assert.deepEqual(exerciseKeyMirror(exerciseKeyMirror(KEY)), KEY);
});

test("leaves the given key unchanged", () => {
  const before: string = JSON.stringify(KEY);
  exerciseKeyMirror(KEY);
  assert.equal(JSON.stringify(KEY), before);
});
