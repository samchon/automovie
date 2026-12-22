import {
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { AutoMovieHumanoidBone, IAutoMovieBone, IAutoMoviePose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createBentHumanSkin } from "../test/skin-rig/createBentHumanSkin";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import { alignHumanSkinJoints } from "./alignHumanSkinJoints";

const { bound, humanoid, native, source, poseOf, expected } = createBentHumanSkin();

test("a skin bound with bent limbs stands on the humanoid at the same clinical angles", (): void => {
  const rig: IHumanDerivedSkinRig = alignHumanSkinJoints(native, source);
  const skin = K.prepareResolvePose(rig.skeleton, rig.jointAxes, rig.restFrames);
  for (const { bone } of humanoid.bones) {
    const [flexion, abduction, twist] = bound[bone] ?? [0, 0, 0];
    const read = rig.restFrames[bone];
    if (read === undefined) continue;
    for (const [axis, angle] of [[read.flexion, flexion], [read.abduction, abduction], [read.twist, twist]] as const)
      assert.ok(Math.abs(axis!.neutral - angle) < 1e-9, bone);
  }
  for (const listed of [
    {},
    { leftUpperLeg: [90, 0, 0], rightUpperLeg: [90, 0, 0], leftLowerLeg: [90, 0, 0], rightLowerLeg: [80, 0, 0] },
    { leftUpperLeg: [30, 20, 0], leftLowerLeg: [15, 0, 0], rightUpperLeg: [-15, 0, 0], rightFoot: [20, 0, 0] },
    { leftUpperArm: [0, 90, 0], rightUpperArm: [170, 0, 0], leftLowerArm: [120, 0, 40], spine: [30, 10, 10] },
  ] satisfies createBentHumanSkin.IAngles[] as createBentHumanSkin.IAngles[]) {
    const pose: IAutoMoviePose = poseOf(listed);
    const places = expected(pose);
    for (const bone of skin(pose)) {
      const gap: number = V.distance(places.get(bone.bone)!.position, bone.worldPosition);
      assert.ok(gap < 1e-9, `${bone.bone} stands ${gap} m away in ${JSON.stringify(listed)}`);
    }
  }
});

test("limbs bound as reflections turn as exact reflections", (): void => {
  const twin: createBentHumanSkin.ISkin = createBentHumanSkin({
    leftUpperLeg: [2, 5, 0], rightUpperLeg: [2, 5, 0], leftLowerArm: [36, 3, 14], rightLowerArm: [36, 3, 14],
    leftUpperArm: [5, 40, 0], rightUpperArm: [5, 40, 0],
  }, true);
  const { jointAxes, restFrames } = alignHumanSkinJoints(twin.native, twin.source);
  const pairs = twin.humanoid.bones.filter(({ bone }) => bone.startsWith("left") && bone !== "leftEye");
  for (const { bone } of pairs) {
    const other = `right${bone.slice(4)}` as AutoMovieHumanoidBone;
    const { x, y, z } = jointAxes[bone]!.flexion;
    assert.deepEqual({ ...jointAxes[other]!.flexion }, { x: -x, y: -y, z }, bone);
    assert.equal(restFrames[other]!.flexion!.neutral, restFrames[bone]!.flexion!.neutral, bone);
  }
});

test("the axes stay square and the root and the face keep their own", (): void => {
  const rig: IHumanDerivedSkinRig = alignHumanSkinJoints(native, source);
  const kept: AutoMovieHumanoidBone[] = [];
  rig.skeleton.bones.forEach(({ bone, rest, axes }, i): void => {
    const before: IAutoMovieBone = native.skeleton.bones[i]!;
    assert.deepEqual(rest, before.rest);
    if (rig.skeleton.bones[i] === before) {
      kept.push(bone);
      return;
    }
    assert.equal(rig.jointAxes[bone], axes);
    const { flexion, abduction, twist } = axes!;
    for (const [a, b] of [[flexion, abduction], [abduction, twist], [twist, flexion]] as const)
      assert.ok(Math.abs(V.dot(a, b)) < 1e-12, bone);
  });
  assert.deepEqual(kept.sort(), ["hips", "jaw", "leftEye", "rightEye"]);
});
