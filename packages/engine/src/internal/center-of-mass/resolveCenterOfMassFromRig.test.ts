import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMoviePhysicalProfile,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { prepareSkeletonPoseResolution } from "../kinematics/forward-kinematics/prepareSkeletonPoseResolution";
import { resolveCenterOfMassFromRig } from "./resolveCenterOfMassFromRig";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const YAW_90: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

function bone(
  name: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  x: number,
  y: number,
  z: number,
  rotation: IAutoMovieQuaternion = IDENTITY,
): IAutoMovieBone {
  return {
    bone: name,
    parent,
    rest: { translation: { x, y, z }, rotation, scale: { x: 1, y: 1, z: 1 } },
    constraint: null,
  };
}

const SKELETON: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    bone("hips", null, 0, 1, 0, YAW_90),
    bone("spine", "hips", 1, 0.5, 0, IDENTITY),
  ],
};

const PROFILE: IAutoMoviePhysicalProfile = {
  id: "rig",
  mass: 5,
  centerOfMass: { x: 0, y: 1.5, z: -1.2 },
  segments: [
    {
      bone: "spine",
      neutral: { position: { x: 0, y: 1.5, z: -1 }, rotation: IDENTITY },
      mass: 5,
      centerOfMass: { x: 0, y: 0, z: -0.2 },
      inertia: { x: 1, y: 2, z: 3 },
      inertiaRotation: IDENTITY,
      shapes: [],
    },
  ],
  joints: [],
  materials: [],
  provenance: "synthetic unit fixture",
};

describe("resolveCenterOfMassFromRig", (): void => {
  test("expresses segment centres in the prepared rig's composed rest frames", (): void => {
    const model = resolveCenterOfMassFromRig(prepareSkeletonPoseResolution(SKELETON), PROFILE);
    assert.equal(model.mass, 5);
    const seg = model.segments[0]!;
    assert.equal(seg.bone, "spine");
    assert.ok(Math.abs(seg.point.x - 0.2) <= 1e-12);
    assert.ok(Math.abs(seg.point.y) <= 1e-12);
    assert.ok(Math.abs(seg.point.z) <= 1e-12);
    assert.ok(Math.abs(seg.axes.y + Math.SQRT1_2) <= 1e-12 && Math.abs(seg.axes.w - Math.SQRT1_2) <= 1e-12);
  });

  test("refuses a rig snapshot not prepared by the engine", (): void => {
    assert.throws(
      (): unknown => resolveCenterOfMassFromRig({ ...prepareSkeletonPoseResolution(SKELETON) }, PROFILE),
      /engine-prepared/,
    );
  });
});
