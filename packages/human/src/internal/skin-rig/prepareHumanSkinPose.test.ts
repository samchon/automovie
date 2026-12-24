import {
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieJointPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createBentHumanSkin } from "../test/skin-rig/createBentHumanSkin";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import { alignHumanSkinJoints } from "./alignHumanSkinJoints";
import { prepareHumanSkinPose } from "./prepareHumanSkinPose";

const { humanoid, native, source, expected } = createBentHumanSkin();
const rig: IHumanDerivedSkinRig = alignHumanSkinJoints(native, source);
const carry = prepareHumanSkinPose(humanoid, rig);

test("a skin stands on the performance's bones whatever its pose names or turns", (): void => {
  const skin = K.prepareResolvePose(rig.skeleton, rig.jointAxes, rig.restFrames);
  const poses: IAutoMovieJointPose[][] = [
    // No bone at all, which rests the humanoid with straight legs and level arms.
    [],
    // A missing angle rests as well.
    [{ bone: "leftUpperArm", flexion: null, abduction: null, twist: 20 }],
    // Turns that the skin's square axes do not make at the same angles.
    [
      { bone: "leftUpperLeg", flexion: 20, abduction: 5, twist: 30 },
      { bone: "rightUpperLeg", flexion: 100, abduction: 20, twist: -30 },
      { bone: "leftLowerArm", flexion: 120, abduction: 0, twist: 40 },
      { bone: "rightHand", flexion: 40, abduction: 10, twist: 0 },
      { bone: "chest", flexion: 20, abduction: 10, twist: 15 },
    ],
  ];
  for (const joints of poses) {
    const places = expected({ skeleton: "skin", root: null, joints });
    for (const { bone, worldPosition, worldRotation } of skin({ skeleton: "skin", root: null, joints: carry(joints) })) {
      const { position, rotation } = places.get(bone)!;
      const gap: number = V.distance(position, worldPosition);
      assert.ok(gap < 1e-9, `${bone} stands ${gap} m away`);
      const { x, y, z } = Q.multiply(Q.inverse(rotation), worldRotation);
      assert.ok(Math.hypot(x, y, z) < 1e-9, `${bone} is turned away`);
    }
  }
});

test("the root and the face keep the angles of the performance", (): void => {
  const joints: IAutoMovieJointPose[] = [
    { bone: "hips", flexion: 1, abduction: 2, twist: 3 },
    { bone: "jaw", flexion: 12, abduction: null, twist: null },
    { bone: "leftEye", flexion: 4, abduction: 5, twist: 0 },
  ];
  assert.deepEqual(carry(joints).slice(0, 3), joints);
});
