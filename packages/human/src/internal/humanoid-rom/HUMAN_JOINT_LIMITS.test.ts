import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_JOINT_LIMITS } from "./HUMAN_JOINT_LIMITS";
import { HUMAN_JOINT_TURNS } from "./HUMAN_JOINT_TURNS";
import { HUMANOID_REST_FRAMES } from "./HUMANOID_REST_FRAMES";

/** Angle of a flexion and an abduction together, degrees, as `swingDeg` states it. */
function cone(flexion: number, abduction: number): number {
  const [f, a] = [flexion, abduction].map((angle) => AutoMovieGeometryMath.cos((angle * Math.PI) / 360));
  return (AutoMovieGeometryMath.acos(f! * a!) * 360) / Math.PI;
}

test("the elbow and the knee bend one way, and the shoulder and the hip reach their cones", (): void => {
  const { leftLowerArm: elbow, leftLowerLeg: knee, leftUpperArm: shoulder, leftUpperLeg: hip, rightUpperArm, rightUpperLeg } = HUMAN_JOINT_LIMITS;
  assert.deepEqual([elbow!.flexion!.min, elbow!.abduction], [0, null]);
  assert.deepEqual([knee!.flexion!.min, knee!.abduction, knee!.twist], [0, null, { min: 0, max: 0 }]);
  for (const arm of [shoulder, rightUpperArm]) assert.equal(arm!.swingDeg, 180);
  assert.ok(cone(shoulder!.flexion!.max, shoulder!.abduction!.max) <= 180);
  assert.ok(nclose(cone(shoulder!.flexion!.max, 0), 180, 1e-9));
  // The greatest flexion alone reaches the cone of the hip, and with abduction it leaves it.
  for (const thigh of [hip, rightUpperLeg]) assert.equal(thigh!.swingDeg, 120);
  assert.ok(nclose(cone(hip!.flexion!.max, 0), 120, 1e-9));
  assert.ok(cone(hip!.flexion!.max, hip!.abduction!.max) > 120);
});

test("the shoulders rest 90 degrees aside, each to its own side", (): void => {
  const { leftUpperArm: left, rightUpperArm: right } = HUMANOID_REST_FRAMES;
  assert.deepEqual([left!.abduction, right!.abduction], [{ sign: 1, neutral: 90 }, { sign: -1, neutral: 90 }]);
});

test("the turn that comes with the bend of a knee lies inside of its range at every bend", (): void => {
  for (const { bone, rows } of HUMAN_JOINT_TURNS) {
    const { flexion, twist, twistFlexed } = HUMAN_JOINT_LIMITS[bone]!;
    for (const { at, turn } of rows) {
      // The range opens evenly from the straight knee to the stated bend.
      const share: number = Math.min(1, at / twistFlexed!.flexion);
      const least: number = twist!.min + share * (twistFlexed!.min! - twist!.min);
      const most: number = twist!.max + share * (twistFlexed!.max - twist!.max);
      assert.ok(at >= flexion!.min && at <= flexion!.max && turn >= least && turn <= most, `${bone} ${at}`);
    }
  }
});

test("the shoulders hold the measured envelope of directions, mirrored from side to side", (): void => {
  const [left, right] = [HUMAN_JOINT_LIMITS.leftUpperArm!, HUMAN_JOINT_LIMITS.rightUpperArm!]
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
