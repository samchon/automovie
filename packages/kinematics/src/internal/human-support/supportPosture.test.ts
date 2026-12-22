import { AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type { AutoMovieHumanoidBone as Bone, IAutoMovieSkeleton } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import { supportPosture } from "./supportPosture";

const BONES: readonly Bone[] = [
  "hips",
  "spine",
  "chest",
  "neck",
  "leftShoulder",
  "rightShoulder",
  "leftUpperArm",
  "rightUpperArm",
  "leftLowerArm",
  "rightLowerArm",
  "leftHand",
  "rightHand",
  "leftUpperLeg",
  "rightUpperLeg",
  "leftLowerLeg",
  "rightLowerLeg",
  "leftFoot",
  "rightFoot",
  "leftToes",
  "rightToes",
];

const PARENTS: ReadonlyMap<Bone, Bone | null> = new Map(
  BONES.map((bone) => [bone, bone === "hips" ? null : "hips"]),
);

const SKELETON: IAutoMovieSkeleton = {
  id: "mirror-test",
  bones: BONES.map((bone) => ({
    bone,
    parent: bone === "hips" ? null : "hips",
    rest: Transform.identity(),
    constraint: {
      flexion: { min: -30, max: 90 },
      abduction: { min: -40, max: 40 },
      twist: { min: -50, max: 50 },
    },
  })),
};

const RIG: IRig = {
  skeleton: SKELETON,
  parents: PARENTS,
  sites: new Map(),
};

describe("supportPosture ISupportKey.mirrored", () => {
  test("reflects body-form posture across sagittal YZ plane", () => {
    const res = supportPosture(
      {
        time: "peak",
        mirrored: true,
        posture: {
          trunk: { yaw: 25, pitch: 15, roll: -10, spine: [12, 8, -14], chest: [6, -5, 10], neck: 4 },
          both: { knee: 20 },
          left: { hip: 45, spread: 10, turn: -5, shoulder: 30, raise: 15, elbow: 60 },
          right: { hip: -10, knee: 5, ankle: -8 },
        },
      },
      new Map(),
      PARENTS,
      RIG,
    );
    assert.ok(res);
    assert.equal(res.yaw, -25);
    assert.equal(res.pitch, 15);
    assert.equal(res.roll, 10);
    assert.deepEqual(res.joints.spine, [12, -8, 14]);
    assert.deepEqual(res.joints.chest, [6, 5, -10]);
    assert.deepEqual(res.joints.neck, [4, 0, 0]);
    // Original left moves to right; original right moves to left.
    assert.deepEqual(res.joints.rightUpperLeg, [45, 10, -5]);
    assert.deepEqual(res.joints.rightLowerLeg, [20, 0, 0]);
    assert.deepEqual(res.joints.rightUpperArm, [30, 15, 0]);
    assert.deepEqual(res.joints.rightLowerArm, [60, 0, 0]);
    assert.deepEqual(res.joints.leftUpperLeg, [-10, 0, 0]);
    assert.deepEqual(res.joints.leftLowerLeg, [5, 0, 0]);
    assert.deepEqual(res.joints.leftFoot, [-8, 0, 0]);
  });

  test("reflects joints-form posture including jointRange shares on midline bones", () => {
    const res = supportPosture(
      {
        time: "peak",
        mirrored: true,
        posture: {
          yaw: -30,
          pitch: 20,
          roll: 12,
          joints: {
            spine: {
              flexion: 10,
              abduction: { type: "jointRange", share: 0.5 },
              twist: -20,
            },
            leftUpperArm: [40, 25, -15],
            rightLowerLeg: { flexion: 75 },
          },
        },
      },
      new Map(),
      PARENTS,
      RIG,
    );
    assert.ok(res);
    assert.equal(res.yaw, 30);
    assert.equal(res.pitch, 20);
    assert.equal(res.roll, -12);
    // spine abduction share 0.5 -> negated to -0.5 -> 0.5 * min(-40) = -20.
    assert.deepEqual(res.joints.spine, [10, -20, 20]);
    assert.deepEqual(res.joints.rightUpperArm, [40, 25, -15]);
    assert.deepEqual(res.joints.leftLowerLeg, [75, 0, 0]);
    assert.equal(res.joints.leftUpperArm, undefined);
    assert.equal(res.joints.rightLowerLeg, undefined);
  });

  test("reflects entered posture when mirrored is true", () => {
    const entry = new Map([
      ["spine" as Bone, { bone: "spine" as Bone, flexion: 5, abduction: 10, twist: -8 }],
      ["leftUpperLeg" as Bone, { bone: "leftUpperLeg" as Bone, flexion: 30, abduction: 12, twist: 4 }],
    ]);
    const res = supportPosture(
      { time: "peak", mirrored: true, posture: "entered" },
      entry,
      PARENTS,
      RIG,
    );
    assert.ok(res);
    assert.deepEqual(res.joints.spine, [5, -10, 8]);
    assert.deepEqual(res.joints.rightUpperLeg, [30, 12, 4]);
  });
});
