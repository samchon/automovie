import assert from "node:assert/strict";
import type {
  IAutoMovieBone,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstanceUpdateResult,
  IAutoMovieJointPose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";
import { test } from "vitest";

import { prepareHumanSkin } from "../internal/skin-rig/prepareHumanSkin";
import { createHumanSkinTubeFace } from "../internal/test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../internal/test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../internal/test/skin-rig/createHumanSkinTubeMesh";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { listHumanCaptureBodyEntries } from "./listHumanCaptureBodyEntries";

test("combined limit poses use each side's own clinical endpoint", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    createHumanSkinTubeMesh(),
    createHumanSkinTubeFrames(),
    { ...createHumanSkinTubeFace(), contact: false },
  );
  const bones: IAutoMovieBone[] = structuredClone(prepared.skeleton.bones);
  for (const bone of bones) {
    if (bone.bone === "leftUpperArm") bone.constraint!.abduction!.max = 156;
    if (bone.bone === "rightUpperArm") bone.constraint!.abduction!.max = 162;
    if (bone.bone === "rightUpperLeg") bone.constraint!.flexion!.max = 127;
    if (bone.bone === "rightThumbMetacarpal")
      bone.constraint!.abduction!.max = 24;
  }
  const entries: IHumanCapturePoseEntry[] = listHumanCaptureBodyEntries({
    bones,
  });
  const raised: IHumanCapturePoseEntry = entries.find(
    (entry: IHumanCapturePoseEntry): boolean =>
      entry.name === "arms-overhead-twisted",
  )!;
  const hips: IHumanCapturePoseEntry = entries.find(
    (entry: IHumanCapturePoseEntry): boolean =>
      entry.name === "hip-flexion-limit-both",
  )!;
  const hand: IHumanCapturePoseEntry = entries.find(
    (entry: IHumanCapturePoseEntry): boolean => entry.name === "hand-spread",
  )!;
  // The clinical endpoint includes the girdle's share of the elevation.
  const elevation = (side: "left" | "right"): number =>
    raised.joints
      .filter(
        (joint: IAutoMovieJointPose): boolean =>
          joint.bone === `${side}Shoulder` || joint.bone === `${side}UpperArm`,
      )
      .reduce((sum: number, joint: IAutoMovieJointPose): number => sum + (joint.abduction ?? 0), 0);
  assert.equal(elevation("left"), 156);
  assert.equal(elevation("right"), 162);
  assert.equal(
    hips.joints.find(
      (joint: IAutoMovieJointPose): boolean => joint.bone === "rightUpperLeg",
    )!.flexion,
    127,
  );
  assert.equal(
    hand.joints.find(
      (joint: IAutoMovieJointPose): boolean =>
        joint.bone === "rightThumbMetacarpal",
    )!.abduction,
    24,
  );
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation A clinical shoulder endpoint already includes the girdle's share, so a capture pose that adds a girdle field on top asks for more elevation than a person reaches.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Pose every whole-body entry on the prepared skin and measure each humerus against the trunk in its frontal and sagittal planes.
 *
 * @evidence contracts/development/testing.md#independent-expectations The trunk frame comes from the hips and the hip joints, which no arm pose moves. Within 45 degrees of overhead, the frontal and sagittal angles measure the arm's lean, and an angle past overhead is unwrapped beyond 180 degrees, so an arm crossed over the head reads as more than the limit. The limit is the skeleton's own abduction and flexion maximum, with two degrees for the bone axes, far below the 16 to 35 degree crossings this guards against.
 */
test("no capture pose raises a humerus past its clinical shoulder limit", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    createHumanSkinTubeMesh(),
    createHumanSkinTubeFrames(),
    { ...createHumanSkinTubeFace(), contact: false },
  );
  const instance: IAutoMovieHumanSkinInstance = prepared.instantiate();
  const limits: Record<"abduction" | "flexion", number> = {
    abduction: Math.max(
      ...prepared.skeleton.bones
        .filter((bone: IAutoMovieBone): boolean => /UpperArm$/.test(bone.bone))
        .map((bone: IAutoMovieBone): number => bone.constraint!.abduction!.max),
    ),
    flexion: Math.max(
      ...prepared.skeleton.bones
        .filter((bone: IAutoMovieBone): boolean => /UpperArm$/.test(bone.bone))
        .map((bone: IAutoMovieBone): number => bone.constraint!.flexion!.max),
    ),
  };
  const point = (name: string): THREE.Vector3 => {
    const bone: IAutoMovieResolvedBone | undefined = instance
      .resolvedBones()
      .find((entry: IAutoMovieResolvedBone): boolean => entry.bone === name);
    const p: IAutoMovieVector3 = bone!.worldPosition;
    return new THREE.Vector3(p.x, p.y, p.z);
  };
  try {
    const exceeded: string[] = [];
    for (const entry of listHumanCaptureBodyEntries(prepared.skeleton)) {
      if (!entry.joints.some((joint: IAutoMovieJointPose): boolean => /UpperArm$/.test(joint.bone))) continue;
      instance.applyPose({ skeleton: prepared.skeleton.id, root: null, joints: [...entry.joints] });
      const lateral: THREE.Vector3 = point("leftUpperLeg").sub(point("rightUpperLeg")).normalize();
      const rough: THREE.Vector3 = point("hips").sub(point("upperChest")).normalize();
      const forward: THREE.Vector3 = new THREE.Vector3().crossVectors(lateral, rough).normalize();
      if (point("rightToes").sub(point("rightFoot")).dot(forward) < 0) forward.negate();
      const down: THREE.Vector3 = new THREE.Vector3().crossVectors(forward, lateral).normalize();
      if (down.dot(rough) < 0) down.negate();
      for (const side of ["left", "right"] as const) {
        const arm: THREE.Vector3 = point(`${side}LowerArm`).sub(point(`${side}UpperArm`)).normalize();
        const outward: THREE.Vector3 = side === "left" ? lateral : lateral.clone().negate();
        const unwrap = (radians: number): number => {
          const degrees: number = (radians * 180) / Math.PI;
          return degrees < -90 ? degrees + 360 : degrees;
        };
        // Only near overhead does each plane's angle measure the lean past
        // vertical; a forward reach across the body is not a lean.
        if (arm.dot(down) > -Math.SQRT1_2) continue;
        const abduction: number = unwrap(Math.atan2(arm.dot(outward), arm.dot(down)));
        const flexion: number = unwrap(Math.atan2(arm.dot(forward), arm.dot(down)));
        if (abduction > limits.abduction + 2 || flexion > limits.flexion + 2)
          exceeded.push(`${entry.name} ${side}: abduction ${abduction.toFixed(1)}, flexion ${flexion.toFixed(1)}`);
      }
    }
    assert.deepEqual(exceeded, []);
  } finally {
    instance.dispose();
  }
});

/** Submit all combinations and sweep entries to the same admission check as the capture subject. */
test("the prepared skin admits every whole-body pose, including the spread thumb", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    createHumanSkinTubeMesh(),
    createHumanSkinTubeFrames(),
    { ...createHumanSkinTubeFace(), contact: false },
  );
  const instance: IAutoMovieHumanSkinInstance = prepared.instantiate();
  try {
    const refused: string[] = [];
    for (const entry of listHumanCaptureBodyEntries(prepared.skeleton)) {
      const result: IAutoMovieHumanSkinInstanceUpdateResult =
        instance.applyPose({
          skeleton: prepared.skeleton.id,
          root: null,
          joints: [...entry.joints],
        });
      if (!result.success) refused.push(`${entry.name} - ${result.errors.map((e) => e.reason).join("; ")}`);
    }
    assert.deepEqual(refused, []);
  } finally {
    instance.dispose();
  }
});
