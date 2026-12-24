import type {
  IAutoMovieAngleRange,
  IAutoMovieBone,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieJointPose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { prepareHumanSkinTube } from "../../internal/test/skin-rig/prepareHumanSkinTube";
import { HUMAN_CAPTURE_STANCES } from "./HUMAN_CAPTURE_STANCES";
import type { HumanCaptureStance } from "./HumanCaptureStance";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { prepareHumanCapturePose } from "./prepareHumanCapturePose";
import { prepareHumanCaptureStance } from "./prepareHumanCaptureStance";
import { sweepHumanCaptureJoints } from "./sweepHumanCaptureJoints";

const { skin: prepared }: { readonly skin: IAutoMovieHumanPreparedSkin } = prepareHumanSkinTube(false);

/** Every named stance and every step of the sweep on one skeleton. */
function entriesOf(skeleton: IAutoMovieHumanPreparedSkin["skeleton"]): IHumanCapturePoseEntry[] {
  const stand: ReturnType<typeof prepareHumanCaptureStance> = prepareHumanCaptureStance(skeleton);
  return [
    ...Object.entries(HUMAN_CAPTURE_STANCES).map(([name, stance]) => ({ name, joints: stand(stance) })),
    ...sweepHumanCaptureJoints(skeleton),
  ];
}

test("a share of a stance is a share of the range of each person and side", (): void => {
  const range = (min: number, max: number): IAutoMovieAngleRange => ({ min, max });
  const bone = (name: IAutoMovieBone["bone"], flexion: IAutoMovieAngleRange | null, twist: IAutoMovieAngleRange | null): IAutoMovieBone => ({
    ...prepared.skeleton.bones[0]!, bone: name, constraint: { flexion, abduction: null, twist },
  });
  const stand: ReturnType<typeof prepareHumanCaptureStance> = prepareHumanCaptureStance({ bones: [
    bone("leftUpperLeg", range(-20, 100), range(-40, 30)),
    bone("rightUpperLeg", range(-10, 127), range(10, 50)),
    { ...bone("spine", null, null), constraint: null },
  ] });
  const read = (stance: HumanCaptureStance): (string | number | null)[][] =>
    stand(stance).map(({ bone, flexion, abduction, twist }: IAutoMovieJointPose) => [bone, flexion, abduction, twist]);
  assert.deepEqual(read({ UpperLeg: [1, 1, 0] }), [
    ["leftUpperLeg", 100, null, 0],
    // Zero lies outside of this range, whose nearest end stands for it.
    ["rightUpperLeg", 127, null, 10],
  ]);
  assert.deepEqual(read({ rightUpperLeg: [-0.5] }), [["rightUpperLeg", -5, null, null]]);
  assert.deepEqual(read({ leftUpperLeg: [null, null, -1] }), [["leftUpperLeg", null, null, -40]]);
  // A bone without a range and one that the body lacks stay as they are.
  assert.deepEqual(read({ spine: [1], rightHand: [1] }), []);
});

test("the names of the bent ankles say how the toes turn", (): void => {
  const toes = Object.entries(HUMAN_CAPTURE_STANCES).filter(([name]) => name.startsWith("ankle-"))
    .map(([name, stance]: [string, HumanCaptureStance]) => [name.split("-").at(-1), Math.sign(stance.rightToes![0]!)]);
  assert.deepEqual(toes, [["curled", -1], ["up", 1]]);
});

test("the prepared skin admits every named pose and every step of the sweep", (): void => {
  const instance: IAutoMovieHumanSkinInstance = prepared.instantiate();
  const poseOf: ReturnType<typeof prepareHumanCapturePose> = prepareHumanCapturePose(prepared);
  try {
    const refused: string[] = [];
    for (const { name, joints } of entriesOf(prepared.skeleton)) {
      const result: ReturnType<typeof instance.applyPose> = instance.applyPose(poseOf(joints));
      if (!result.success) refused.push(`${name} - ${result.errors.map(({ reason }) => reason).join("; ")}`);
    }
    assert.deepEqual(refused, []);
  } finally {
    instance.dispose();
  }
});

test("no pose raises a humerus past its clinical shoulder limit", (): void => {
  const instance: IAutoMovieHumanSkinInstance = prepared.instantiate();
  const poseOf: ReturnType<typeof prepareHumanCapturePose> = prepareHumanCapturePose(prepared);
  const limit = (axis: "abduction" | "flexion"): number => Math.max(...prepared.skeleton.bones
    .filter(({ bone }) => bone.endsWith("UpperArm")).map(({ constraint }) => constraint![axis]!.max));
  const [most, forth]: [number, number] = [limit("abduction"), limit("flexion")];
  const point = (name: string): THREE.Vector3 => {
    const { x, y, z } = instance.resolvedBones().find(({ bone }) => bone === name)!.worldPosition;
    return new THREE.Vector3(x, y, z);
  };
  try {
    const exceeded: string[] = [];
    for (const { name, joints } of entriesOf(prepared.skeleton)) {
      if (!joints.some(({ bone }) => bone.endsWith("UpperArm"))) continue;
      instance.applyPose(poseOf(joints));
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
          const degrees: number = radians * 180 / Math.PI;
          return degrees < -90 ? degrees + 360 : degrees;
        };
        // Only near overhead does each plane's angle measure the lean past
        // vertical; a forward reach across the body is not a lean.
        if (arm.dot(down) > -Math.SQRT1_2) continue;
        const abduction: number = unwrap(Math.atan2(arm.dot(outward), arm.dot(down)));
        const flexion: number = unwrap(Math.atan2(arm.dot(forward), arm.dot(down)));
        if (abduction > most + 2 || flexion > forth + 2)
          exceeded.push(`${name} ${side}: abduction ${abduction.toFixed(1)}, flexion ${flexion.toFixed(1)}`);
      }
    }
    assert.deepEqual(exceeded, []);
  } finally {
    instance.dispose();
  }
});
