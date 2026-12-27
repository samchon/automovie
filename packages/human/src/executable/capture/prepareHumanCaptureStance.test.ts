import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../internal/body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_FINGER_FORMS } from "../../internal/profile-loft/limb/HUMAN_FINGER_FORMS";
import { HUMAN_TEST_PEOPLE } from "../../internal/test/people/HUMAN_TEST_PEOPLE";
import { createHumanClinicalRig } from "../../internal/test/skin-rig/createHumanClinicalRig";
import { bindHumanTube } from "../../internal/test/skin-rig/bindHumanTube";
import { HUMAN_CAPTURE_STANCES } from "./HUMAN_CAPTURE_STANCES";
import type { HumanCaptureStance } from "./HumanCaptureStance";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import type { IHumanCaptureStand } from "./IHumanCaptureStand";
import { listHumanClinicalJoints } from "./listHumanClinicalJoints";
import { prepareHumanCaptureStand } from "./prepareHumanCaptureStand";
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

test("a relaxed limb stands at the angle of the person inside of its range", (): void => {
  const skin: IAutoMovieSkinRig = createHumanClinicalRig({
    leftUpperArm: { abduction: [-30, 180] }, rightUpperArm: { abduction: [10, 180] }, leftFoot: { abduction: [-25, 25] },
  });
  const read = (UpperArm: number): number[] =>
    prepareHumanCaptureStance(skin, { UpperArm, UpperLeg: 0, Foot: -2 })({ UpperArm: [null, "relaxed"], leftFoot: [null, "relaxed"] }).map(({ value }) => value);
  assert.deepEqual(read(32), [32, 32, -2]);
  assert.deepEqual(read(3), [3, 10, -2]);
});

test("the ankles of a relaxed person stand under the hips on level soles", (): void => {
  const instance: IAutoMovieHumanSkinInstance = prepared.instantiate();
  const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(HUMAN_TEST_PEOPLE.averageMan.params);
  const read = (): Readonly<Record<string, IAutoMovieResolvedBone>> =>
    Object.fromEntries(instance.resolvedBones().map((bone) => [bone.bone, bone]));
  try {
    const before: ReturnType<typeof read> = read();
    // The tube is thin, so only its bones say how far the legs close.
    const relaxed: IHumanCaptureStand = prepareHumanCaptureStand({ ...measures, thighCircumference: 60, kneeCircumference: 60, calfCircumference: 60 }, prepared.restBones);
    const { UpperLeg, Foot } = HUMAN_CAPTURE_STANCES.standing;
    assert.ok(instance.applyPose({ root: null, values: prepareHumanCaptureStance(rig, relaxed)({ UpperLeg, Foot }) }).success);
    const after: ReturnType<typeof read> = read();
    for (const side of ["left", "right"] as const) {
      const [hip, ankle]: IAutoMovieVector3[] = ["UpperLeg", "Foot"].map((name) => after[`${side}${name}`]!.worldPosition);
      assert.ok(Math.abs(before[`${side}Foot`]!.worldPosition.z - hip!.z) > 0.02);
      assert.ok(Math.abs(ankle!.z - hip!.z) < 1e-4, `${side} ankle at ${ankle!.z} under ${hip!.z}`);
      const [from, to]: IAutoMovieQuaternion[] = [before, after].map((bones) => bones[`${side}Foot`]!.worldRotation);
      const same: number = Math.abs(from!.x * to!.x + from!.y * to!.y + from!.z * to!.z + from!.w * to!.w);
      assert.ok(same > 1 - 1e-7, `${side} foot turns by ${2 * AutoMovieGeometryMath.acos(same) * 180 / Math.PI} degrees`);
    }
  } finally {
    instance.dispose();
  }
});

test("the fingers of a standing person hang bent and close together, with the thumb beside the index finger", (): void => {
  const instance: IAutoMovieHumanSkinInstance = prepared.instantiate();
  const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(HUMAN_TEST_PEOPLE.averageMan.params);
  try {
    assert.ok(instance.applyPose({ root: null, values: prepareHumanCaptureStance(rig)(HUMAN_CAPTURE_STANCES.standing) }).success);
    const bones: ReadonlyMap<string, IAutoMovieResolvedBone> = new Map(instance.resolvedBones().map((bone) => [bone.bone, bone]));
    const at = (name: string): THREE.Vector3 => {
      const { x, y, z } = bones.get(name)!.worldPosition;
      return new THREE.Vector3(x, y, z);
    };
    const degrees = (radians: number): number => radians * 180 / Math.PI;
    for (const side of ["left", "right"] as const) {
      const bone = (from: string, to: string): THREE.Vector3 => at(`${side}${to}`).sub(at(`${side}${from}`)).normalize();
      const along: THREE.Vector3 = bone("Hand", "MiddleProximal");
      const across: THREE.Vector3 = bone("LittleProximal", "IndexProximal");
      across.addScaledVector(along, -across.dot(along)).normalize();
      const palm: THREE.Vector3 = new THREE.Vector3().crossVectors(along, across).multiplyScalar(side === "left" ? 1 : -1);
      // The figure looks along +X with its right side at +Z.
      const inwards: THREE.Vector3 = new THREE.Vector3(0, 0, side === "left" ? 1 : -1);
      assert.ok(degrees(palm.angleTo(inwards)) < 30, `${side} palm looks ${degrees(palm.angleTo(inwards)).toFixed(1)} degrees away from the thigh`);
      // The way across the hand tells how far a finger leaves the others, and the rest of its way how far it bends. In the bound
      // hand the fingers fan out by 29 degrees. Relaxed ones close to the middle finger, for they are narrower than the knuckles.
      const spreads: number[] = ["Index", "Middle", "Ring", "Little"].map((finger) => degrees(AutoMovieGeometryMath.asin(bone(`${finger}Proximal`, `${finger}Intermediate`).dot(across))));
      const told: string = `${side} fingers lie at ${spreads.map((spread) => spread.toFixed(1)).join(", ")} degrees`;
      assert.ok(spreads.slice(1).every((spread, i) => spread > spreads[i]!), told);
      assert.ok(spreads[3]! - spreads[0]! < 20, told);
      for (const finger of ["Index", "Middle", "Ring", "Little"]) {
        const bent: number = degrees(bone(`${finger}Proximal`, `${finger}Intermediate`).angleTo(bone(`${finger}Intermediate`, `${finger}Distal`)));
        assert.ok(bent > 22 && bent < 38, `${side} ${finger} bends by ${bent.toFixed(1)} degrees`);
      }
      // Fingers that only lie parallel stand open at their ends, where they are narrower than at the middle joints.
      const broad: number[] = [HUMAN_FINGER_FORMS.index!, HUMAN_FINGER_FORMS.middle!, HUMAN_FINGER_FORMS.ring!, HUMAN_FINGER_FORMS.pinky!].map(({ skin }) =>
        skin.stations.find(({ place }) => place === 3)!.girth.handCircumference! * measures.handCircumference / Math.PI);
      const ends: number[] = ["Index", "Middle", "Ring", "Little"].map((finger) => 1000 * at(`${side}${finger}Distal`).dot(across));
      ends.slice(1).forEach((end, i) => {
        const open: number = (ends[i]! - end - (broad[i]! + broad[i + 1]!) / 2) / broad[i + 1]!;
        assert.ok(open < 1 / 3, `${side} fingers ${i + 1} and ${i + 2} stand open by ${open.toFixed(2)} of a finger at their end joints`);
      });
      // The tip of a resting thumb lies beside the middle joint of the index finger. Its end is nearly straight, so the tip lies
      // on the way of the bone before it. ESTIMATE: nine tenths of that bone farther.
      const [root, middle, before, end]: THREE.Vector3[] =
        ["IndexProximal", "IndexIntermediate", "ThumbProximal", "ThumbDistal"].map((name) => at(side + name));
      const tip: THREE.Vector3 = end!.clone().addScaledVector(end!.clone().sub(before!), 0.9);
      const size: number = root!.distanceTo(middle!);
      const [way, aside]: [number, number] = [tip.distanceTo(middle!) / size, tip.clone().sub(middle!).dot(across) / size];
      assert.ok(way < 0.75, `${side} thumb ends ${way.toFixed(2)} of the index finger's first bone away from the middle joint`);
      assert.ok(aside > 0.15, `${side} thumb ends ${aside.toFixed(2)} of the index finger's first bone beside the middle joint`);
    }
  } finally {
    instance.dispose();
  }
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
        const abduction: number = unwrap(AutoMovieGeometryMath.atan2(arm.dot(outward), arm.dot(down)));
        const flexion: number = unwrap(AutoMovieGeometryMath.atan2(arm.dot(forward), arm.dot(down)));
        if (abduction > most + 2 || flexion > forth + 2)
          exceeded.push(`${name} ${side}: abduction ${abduction.toFixed(1)}, flexion ${flexion.toFixed(1)}`);
      }
    }
    assert.deepEqual(exceeded, []);
  } finally {
    instance.dispose();
  }
});
