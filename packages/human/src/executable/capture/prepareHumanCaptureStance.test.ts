import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieSkinRig,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { createHumanClinicalRig } from "../../internal/test/skin-rig/createHumanClinicalRig";
import { bindHumanTube } from "../../internal/test/skin-rig/bindHumanTube";
import { HUMAN_CAPTURE_STANCES } from "./HUMAN_CAPTURE_STANCES";
import type { HumanCaptureStance } from "./HumanCaptureStance";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { listHumanClinicalJoints } from "./listHumanClinicalJoints";
import { prepareHumanCaptureStance } from "./prepareHumanCaptureStance";
import { sweepHumanCaptureJoints } from "./sweepHumanCaptureJoints";

const { skin: prepared }: { readonly skin: IAutoMovieHumanPreparedSkin } = bindHumanTube(false);
const rig: IAutoMovieSkinRig = prepared.model.rig!;

/** Every named stance and every step of the sweep on the rig of the tube. */
function listEntries(): IHumanCapturePoseEntry[] {
  const stand: ReturnType<typeof prepareHumanCaptureStance> = prepareHumanCaptureStance(rig);
  return [
    ...Object.entries(HUMAN_CAPTURE_STANCES).map(([name, stance]) => ({ name, values: stand(stance) })),
    ...sweepHumanCaptureJoints(rig),
  ];
}

test("a share of a stance is a share of the range of each person and side", (): void => {
  const stand: ReturnType<typeof prepareHumanCaptureStance> = prepareHumanCaptureStance(createHumanClinicalRig({
    leftUpperLeg: { flexion: [-20, 100], twist: [-40, 30] },
    rightUpperLeg: { flexion: [-10, 127], twist: [10, 50] },
    spine: {},
  }));
  const read = (stance: HumanCaptureStance): (string | number | undefined)[][] =>
    stand(stance).map(({ coordinate: { of, axis }, value }) => [of, axis, value]);
  assert.deepEqual(read({ UpperLeg: [1, 1, 0] }), [
    ["leftUpperLeg", "flexion", 100],
    ["leftUpperLeg", "twist", 0],
    ["rightUpperLeg", "flexion", 127],
    // Zero lies outside of this range, whose nearest end stands for it.
    ["rightUpperLeg", "twist", 10],
  ]);
  assert.deepEqual(read({ rightUpperLeg: [-0.5] }), [["rightUpperLeg", "flexion", -5]]);
  assert.deepEqual(read({ leftUpperLeg: [null, null, -1] }), [["leftUpperLeg", "twist", -40]]);
  // A bone without a range and one that the body lacks stay as they are.
  assert.deepEqual(read({ spine: [1], rightHand: [1] }), []);
});

test("a hanging arm stands at the angle of the person inside of its range", (): void => {
  const skin: IAutoMovieSkinRig = createHumanClinicalRig({ leftUpperArm: { abduction: [-30, 180] }, rightUpperArm: { abduction: [10, 180] } });
  const read = (degrees: number): number[] =>
    prepareHumanCaptureStance(skin, degrees)({ UpperArm: [null, "hanging"] }).map(({ value }) => value);
  assert.deepEqual(read(32), [32, 32]);
  assert.deepEqual(read(3), [3, 10]);
});

test("the names of the bent ankles say how the toes turn", (): void => {
  const toes = Object.entries(HUMAN_CAPTURE_STANCES).filter(([name]) => name.startsWith("ankle-"))
    .map(([name, stance]: [string, HumanCaptureStance]) => [name.split("-").at(-1), Math.sign(stance.rightToes![0]!)]);
  assert.deepEqual(toes, [["curled", -1], ["up", 1]]);
});

test("the prepared skin admits every named pose and every step of the sweep", (): void => {
  const instance: IAutoMovieHumanSkinInstance = prepared.instantiate();
  try {
    const changed: string[] = [];
    for (const { name, values } of listEntries()) {
      const result: ReturnType<typeof instance.applyPose> = instance.applyPose({ root: null, values });
      assert.ok(result.success);
      for (const { reason } of result.warnings ?? []) changed.push(`${name} - ${reason}`);
    }
    assert.deepEqual(changed, []);
  } finally {
    instance.dispose();
  }
});

test("no pose raises a humerus past its clinical shoulder limit", (): void => {
  const instance: IAutoMovieHumanSkinInstance = prepared.instantiate();
  const limit = (axis: "abduction" | "flexion"): number => Math.max(...listHumanClinicalJoints(rig)
    .filter(({ bone }) => bone.endsWith("UpperArm")).map(({ axes }) => axes.find(({ id }) => id === axis)!.most));
  const [most, forth]: [number, number] = [limit("abduction"), limit("flexion")];
  const point = (name: string): THREE.Vector3 => {
    const { x, y, z } = instance.resolvedBones().find(({ bone }) => bone === name)!.worldPosition;
    return new THREE.Vector3(x, y, z);
  };
  try {
    const exceeded: string[] = [];
    for (const { name, values } of listEntries()) {
      if (!values.some(({ coordinate }) => coordinate.of.endsWith("UpperArm"))) continue;
      instance.applyPose({ root: null, values });
      const lateral: THREE.Vector3 = point("leftUpperLeg").sub(point("rightUpperLeg")).normalize();
      const rough: THREE.Vector3 = point("hips").sub(point("chest")).normalize();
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
