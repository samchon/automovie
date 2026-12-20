import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
const prepareResolvePose = SharedKinematics.prepareResolvePose;

import { HELPER_DRIVER_TEST_SKELETON } from "../test/helper-joints/HELPER_DRIVER_TEST_SKELETON";

const angle = AutoMovieGeometryQuaternion.angle;
const inverse = AutoMovieGeometryQuaternion.inverse;
const multiply = AutoMovieGeometryQuaternion.multiply;
const axisAngle = AutoMovieGeometryRotationOperations.axisAngle;
const prepareHelperLocals = AutoMovieGeometrySkinning.prepareHelperLocals;

const resolve = prepareResolvePose(HELPER_DRIVER_TEST_SKELETON);
const REST: IAutoMovieResolvedBone[] = posed([]);
const locals = prepareHelperLocals(HELPER_DRIVER_TEST_SKELETON.helpers!, REST);

function posed(
  joints: Pick<IAutoMovieJointPose, "bone" | "flexion" | "abduction" | "twist">[],
): IAutoMovieResolvedBone[] {
  return resolve({
    skeleton: HELPER_DRIVER_TEST_SKELETON.id,
    root: null,
    joints,
  });
}

/** A helper's turn from rest about its X axis, degrees. */
function turned(index: number, bones: readonly IAutoMovieResolvedBone[]): number {
  const local: IAutoMovieQuaternion = multiply(
    inverse(HELPER_DRIVER_TEST_SKELETON.helpers![index]!.rest.rotation),
    locals({}, bones)[index]!.rotation,
  );
  assert.ok(Math.hypot(local.y, local.z) < 1e-12);
  return (2 * Math.atan2(local.x, local.w) * 180) / Math.PI;
}

describe("prepareHelperLocals with segment-twist helpers", (): void => {
  // The laws of SOMA-X's tests/test_procedural_transforms.py (01ab5b5).
  test("rests at the rest pose", (): void => {
    for (const index of [0, 1]) assert.ok(nclose(turned(index, REST), 0, 1e-9));
  });

  test("unwinds the segment's own twist by what is left of the segment", (): void => {
    for (const twist of [-150, -70, 25, 90, 170])
      assert.ok(nclose(turned(0, posed([{ bone: "leftUpperArm", flexion: 0, abduction: 0, twist }])), -0.75 * twist, 1e-9));
    // With a swing, the source's reading: four times the arc tangent of half the turn's.
    for (const twist of [-70, 25]) {
      const swing: number = Math.cos((45 * Math.PI) / 360);
      const half: number = (twist * Math.PI) / 360;
      const read: number = (4 * Math.atan2(swing * Math.sin(half), 1 + swing * Math.cos(half)) * 180) / Math.PI;
      assert.ok(nclose(turned(0, posed([{ bone: "leftUpperArm", flexion: 45, abduction: 0, twist }])), -0.75 * read, 1e-9));
    }
  });

  test("spreads the twist a segment carries for its end, at any bend", (): void => {
    // The frame at the helper is the bent forearm before its twist, turned by the fraction.
    for (const twist of [-80, 60])
      for (const flexion of [0, 90, 140])
        assert.ok(nclose(turned(1, posed([{ bone: "leftLowerArm", flexion, abduction: 0, twist }])), (0.75 - 1) * twist, 1e-9));
    assert.ok(nclose(
      turned(1, posed([
        { bone: "leftLowerArm", flexion: 90, abduction: 0, twist: 60 },
        { bone: "leftHand", flexion: 0, abduction: 0, twist: 12 },
      ])),
      0.75 * 72 - 60,
      1e-9,
    ));
  });

  test("takes up the end bone's twist by the fraction and none of its swing", (): void => {
    for (const twist of [-60, 30]) {
      assert.ok(nclose(turned(0, posed([{ bone: "leftLowerArm", flexion: 0, abduction: 0, twist }])), 0.25 * twist, 1e-9));
      assert.ok(nclose(turned(1, posed([{ bone: "leftHand", flexion: 0, abduction: 0, twist }])), 0.75 * twist, 1e-9));
    }
    assert.ok(nclose(turned(1, posed([{ bone: "leftHand", flexion: 50, abduction: 0, twist: 0 }])), 0, 1e-9));
  });

  test("adds the two channels", (): void => {
    assert.ok(nclose(
      turned(0, posed([
        { bone: "leftUpperArm", flexion: 0, abduction: 0, twist: 40 },
        { bone: "leftLowerArm", flexion: 0, abduction: 0, twist: -20 },
      ])),
      -0.75 * 40 - 0.25 * 20,
      1e-9,
    ));
  });

  test("keeps its turn when the whole body turns, also near a half turn", (): void => {
    const bones: IAutoMovieResolvedBone[] = posed([
      { bone: "leftUpperArm", flexion: 20, abduction: 30, twist: 40 },
      { bone: "leftHand", flexion: 10, abduction: 0, twist: 35 },
    ]);
    const norm: number = Math.sqrt(14);
    for (const short of [1e-3, 1e-5, 1e-7, 0]) {
      const world: IAutoMovieQuaternion = axisAngle(
        { x: 1 / norm, y: -2 / norm, z: 3 / norm },
        180 - (short * 180) / Math.PI,
      );
      const around: IAutoMovieResolvedBone[] = bones.map((bone) => ({
        ...bone,
        worldRotation: multiply(world, bone.worldRotation),
      }));
      for (const index of [0, 1])
        assert.ok(nclose(turned(index, around), turned(index, bones), 1e-9));
    }
  });

  test("stays finite where the swing is a half turn", (): void => {
    const bones: IAutoMovieResolvedBone[] = posed([]).map((bone) =>
      bone.bone === "leftHand" ? { ...bone, worldRotation: { x: 1, y: 0, z: 0, w: 0 } } : bone,
    );
    assert.ok(nclose(turned(1, bones), 0, 1e-9));
  });

  test("replaces clinical angles and rests without posed bones", (): void => {
    const rest: IAutoMovieQuaternion = HELPER_DRIVER_TEST_SKELETON.helpers![0]!.rest.rotation;
    const pose = { helpers: [{ bone: "leftUpperArmTwist1" as const, flexion: 30, abduction: null, twist: null }] };
    assert.ok(nclose(angle(locals(pose)[0]!.rotation, rest), 0, 1e-12));
    const bones: IAutoMovieResolvedBone[] = posed([{ bone: "leftUpperArm", flexion: 0, abduction: 0, twist: 40 }]);
    assert.ok(nclose(angle(locals(pose, bones)[0]!.rotation, rest), (30 * Math.PI) / 180, 1e-9));
  });

  test("carries the pose's scale and rests a helper the pose does not list at one", (): void => {
    const frames = locals({ helpers: [{ bone: "leftLowerArmTwist", flexion: null, abduction: null, twist: null, scale: { x: 1.3, y: 1, z: 0.9 } }] });
    assert.deepEqual(frames[2]!.scale, { x: 1.3, y: 1, z: 0.9 });
    assert.deepEqual(locals({})[2]!.scale, { x: 1, y: 1, z: 1 });
  });

  test("needs the rest bones for a segment-twist helper", (): void => {
    assert.throws(() => prepareHelperLocals(HELPER_DRIVER_TEST_SKELETON.helpers!), /need the skeleton's rest bones/);
  });
});
