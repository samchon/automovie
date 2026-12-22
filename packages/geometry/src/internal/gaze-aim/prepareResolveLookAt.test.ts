import type { IAutoMovieMotionSample } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareResolveLookAt } from "./prepareResolveLookAt";

test("turn each eye once and leave unrelated channels available to the face", () => {
  const sample: IAutoMovieMotionSample = {
    pose: { skeleton: "face", root: null, joints: [
      { bone: "leftEye", flexion: null, abduction: null, twist: 2 },
    ] },
    expression: {
      preset: "lookLeft", intensity: 0.5, blendshapes: [
        { channel: "eyeLookOutLeft", weight: 1 },
        { channel: "eyeLookOutLeft", weight: 0.25 },
        { channel: "eyeLookUpRight", weight: 0.5 },
        { channel: "jawOpen", weight: 1 },
      ],
    },
  };
  assert.equal(prepareResolveLookAt(undefined)(sample), sample);
  const aim = prepareResolveLookAt({
    type: "bone", horizontalInner: 12, horizontalOuter: 20, verticalDown: 16, verticalUp: 10,
  });
  const result = aim(sample);
  assert.equal(result.pose.joints[0]!.twist, 7);
  assert.equal(result.pose.joints[1]!.twist, 6);
  assert.equal(result.pose.joints[1]!.flexion, -5);
  assert.equal(result.expression?.preset, "neutral");
  assert.deepEqual(result.expression?.blendshapes?.map((row) => row.channel), ["jawOpen"]);
  assert.equal(aim(result), result);
});

test("turn the eyes by a gaze preset that is leaving and keep the face's own preset", () => {
  const aim = prepareResolveLookAt({
    type: "bone", horizontalInner: 12, horizontalOuter: 20, verticalDown: 16, verticalUp: 10,
  });
  const pose: IAutoMovieMotionSample["pose"] = { skeleton: "face", root: null, joints: [] };
  const passing = aim({
    pose, expression: { preset: "happy", intensity: 0.75, leaving: { preset: "lookLeft", intensity: 0.25 }, blendshapes: null },
  });
  assert.deepEqual(passing.pose.joints.map(({ bone, twist }) => [bone, twist]), [["leftEye", 5], ["rightEye", 3]]);
  assert.deepEqual(passing.expression, { preset: "happy", intensity: 0.75, blendshapes: null });

  // Two gaze presets hand over inside the eyes, and nothing of either stays on the face.
  const across = aim({
    pose, expression: { preset: "lookRight", intensity: 0.5, leaving: { preset: "lookLeft", intensity: 0.5 }, blendshapes: null },
  });
  assert.deepEqual(across.pose.joints.map(({ bone, twist }) => [bone, twist]), [["leftEye", 4], ["rightEye", -4]]);
  assert.deepEqual(across.expression, { preset: "neutral", intensity: 0.5, blendshapes: null });
});
