import { AutoMovieGeometryJointRomOperations as Rom } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { DEFAULT_HUMANOID_TURNS } from "../internal/humanoid-rom/DEFAULT_HUMANOID_TURNS";
import { AutoMovieHumanDefaultHumanoidRom } from "./AutoMovieHumanDefaultHumanoidRom";
import { AutoMovieHumanoidRestFrame } from "./AutoMovieHumanoidRestFrame";

test("the elbow and the knee bend one way, and the shoulder and the hip reach their cones", (): void => {
  const { leftLowerArm: elbow, leftLowerLeg: knee, leftUpperArm: shoulder, leftUpperLeg: hip, rightUpperArm, rightUpperLeg } = AutoMovieHumanDefaultHumanoidRom;
  assert.deepEqual([elbow!.flexion!.min, elbow!.abduction], [0, null]);
  assert.deepEqual([knee!.flexion!.min, knee!.abduction, knee!.twist], [0, null, { min: 0, max: 0 }]);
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

test("the turn that comes with the bend of a knee lies inside of its range at every bend", (): void => {
  for (const { bone, rows } of DEFAULT_HUMANOID_TURNS) {
    const past = Rom.prepareJointRomOvershoot(AutoMovieHumanDefaultHumanoidRom[bone]!);
    for (const { at, turn } of rows)
      assert.equal(past({ bone, flexion: at, abduction: 0, twist: turn }), 0, `${bone} ${at}`);
  }
});

test("the shoulders hold the measured envelope of directions, mirrored from side to side", (): void => {
  const [left, right] = [AutoMovieHumanDefaultHumanoidRom.leftUpperArm!, AutoMovieHumanDefaultHumanoidRom.rightUpperArm!]
    .map(({ swingTwist }) => swingTwist!.border!);
  // Direct spherical-coordinate sums of Chen's equations 3.6.1 and 3.6.2
  // with the published sample mean and variance rows of Table 3.3.
  for (const [ray, radius] of [
    [0, 97.4566214], [45, 119.4608024], [90, 132.4305805], [135, 122.4147828],
    [180, 93.3903888], [225, 96.5941329], [270, 60.4497934], [315, 63.1054315],
  ] as const) assert.ok(Math.abs(left![ray]! - radius) < 1e-5, `ray ${ray}`);
  for (const [ray, radius] of left!.entries())
    assert.ok(Math.abs(radius - right![(ray + 180) % 360]!) < 1e-5, `mirrored ray ${ray}`);
});
