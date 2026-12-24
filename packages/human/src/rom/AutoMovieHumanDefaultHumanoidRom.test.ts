import { AutoMovieGeometryJointRomOperations as Rom } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanDefaultHumanoidRom } from "./AutoMovieHumanDefaultHumanoidRom";
import { AutoMovieHumanoidRestFrame } from "./AutoMovieHumanoidRestFrame";

test("the elbow and the knee bend one way, and the shoulder and the hip reach their cones", (): void => {
  const { leftLowerArm: elbow, leftLowerLeg: knee, leftUpperArm: shoulder, leftUpperLeg: hip, rightUpperArm, rightUpperLeg } = AutoMovieHumanDefaultHumanoidRom;
  assert.deepEqual([elbow!.flexion!.min, elbow!.abduction], [0, null]);
  assert.deepEqual([knee!.flexion!.min, knee!.abduction, knee!.twist], [0, null, null]);
  for (const arm of [shoulder, rightUpperArm]) assert.equal(arm!.swingDeg, 180);
  assert.ok(Rom.swingConeAngle(shoulder!.flexion!.max, shoulder!.abduction!.max) <= 180);
  assert.ok(nclose(Rom.swingConeAngle(shoulder!.flexion!.max, 0), 180, 1e-9));
  // The greatest flexion alone reaches the cone of the hip, and with abduction it leaves it.
  for (const thigh of [hip, rightUpperLeg]) assert.equal(thigh!.swingDeg, 120);
  assert.ok(nclose(Rom.swingConeAngle(hip!.flexion!.max, 0), 120, 1e-9));
  assert.ok(Rom.swingConeAngle(hip!.flexion!.max, hip!.abduction!.max) > 120);
});

test("the shoulders rest 90 degrees aside, each to its own side", (): void => {
  const { leftUpperArm: left, rightUpperArm: right } = AutoMovieHumanoidRestFrame;
  assert.deepEqual([left!.abduction, right!.abduction], [{ sign: 1, neutral: 90 }, { sign: -1, neutral: 90 }]);
});
