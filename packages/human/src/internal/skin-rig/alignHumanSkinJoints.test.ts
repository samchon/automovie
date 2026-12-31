import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createBentHumanSkin } from "../test/skin-rig/createBentHumanSkin";
import { placeClinicalBones } from "../test/skin-rig/placeClinicalBones";
import type { IHumanBone } from "./IHumanBone";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import { alignHumanSkinJoints } from "./alignHumanSkinJoints";

const { bound, humanoid, native, source, anglesOf, expected } = createBentHumanSkin();

test("a skin bound with bent limbs stands on the humanoid at the same clinical angles", (): void => {
  const rig: IHumanDerivedSkinRig = alignHumanSkinJoints(native, source);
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
    // Joints bound with a middle angle, turned about their first and last axes together.
    { leftUpperLeg: [20, 15, 30], rightUpperLeg: [-10, 25, -20], rightFoot: [10, 15, -10], leftLowerArm: [60, 5, 30] },
  ] satisfies createBentHumanSkin.IAngles[] as createBentHumanSkin.IAngles[]) {
    const angles: createBentHumanSkin.IAngles = anglesOf(listed);
    const places = expected(angles);
    for (const bone of placeClinicalBones(rig, angles)) {
      const gap: number = AutoMovieGeometryVector3.distance(places.get(bone.bone)!.position, bone.worldPosition);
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
    const other = `right${bone.slice(4)}`;
    const { x, y, z } = jointAxes[bone]!.flexion;
    assert.deepEqual({ ...jointAxes[other]!.flexion }, { x: -x, y: -y, z }, bone);
    assert.equal(restFrames[other]!.flexion!.neutral, restFrames[bone]!.flexion!.neutral, bone);
  }
});

test("the middle axis stays square to the others and the root and the face keep their own", (): void => {
  const rig: IHumanDerivedSkinRig = alignHumanSkinJoints(native, source);
  const kept: string[] = [];
  rig.skeleton.bones.forEach(({ bone, rest, axes }, i): void => {
    const before: IHumanBone = native.skeleton.bones[i]!;
    assert.deepEqual(rest, before.rest);
    if (rig.skeleton.bones[i] === before) {
      kept.push(bone);
      return;
    }
    assert.equal(rig.jointAxes[bone], axes);
    const { flexion, abduction, twist, rotationOrder, twistPlacement } = axes!;
    // A distal twist follows the flexion unless the order says otherwise.
    const [middle, other] = rotationOrder !== "flexion-abduction-twist" && twistPlacement === "distal"
      ? [flexion, abduction] : [abduction, flexion];
    for (const outer of [other, twist])
      assert.ok(Math.abs(AutoMovieGeometryVector3.dot(middle, outer)) < 1e-12, bone);
  });
  assert.deepEqual(kept.sort(), ["hips", "jaw", "leftEye", "rightEye"]);
});
