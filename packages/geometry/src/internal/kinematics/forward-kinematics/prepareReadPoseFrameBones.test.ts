import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometrySkeletonBonesOperations } from "../../../operations/AutoMovieGeometrySkeletonBonesOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

type IPoseFrames = SharedKinematics.IPoseFrames;
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { prepareSkeletonRig } from "./prepareSkeletonRig";
const createIdentityArticulations = SharedKinematics.createIdentityArticulations;
import { prepareComposePreparedPose } from "./prepareComposePreparedPose";
import { preparePoseDemand } from "./preparePoseDemand";
import { prepareReadPoseFrameBones } from "./prepareReadPoseFrameBones";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

function link(
  bone: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  x: number,
  y: number,
): IAutoMovieBone {
  return {
    bone,
    parent,
    rest: {
      translation: { x, y, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    constraint: null,
  };
}

// hips(0,1) → spine(0,1) → head(2,0); hips → leftHand(-3,0); jaw unreachable.
const BODY: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    link("head", "spine", 2, 0),
    link("hips", null, 0, 1),
    link("leftHand", "hips", -3, 0),
    link("spine", "hips", 0, 1),
    link("jaw", "jaw", 0, 0),
  ],
};

function rigOf(skeleton: IAutoMovieSkeleton = BODY): IPreparedSkeletonRig {
  return prepareSkeletonRig(
    skeleton,
    undefined,
    undefined,
    indexSkeletonTopology(skeleton),
  );
}

describe("prepareReadPoseFrameBones", () => {
  test("lists demanded bones in row order and maps them by canonical index", () => {
    const rig: IPreparedSkeletonRig = rigOf();
    const frames: IPoseFrames = prepareComposePreparedPose(rig)(
      createIdentityArticulations(4),
      null,
    );
    const read = prepareReadPoseFrameBones(
      rig,
      preparePoseDemand(rig, ["head", "leftHand"]),
    );
    assert.deepEqual(
      read.list(frames).map(({ bone }) => bone),
      ["leftHand", "head"],
    );
    const map = read.map(frames);
    assert.deepEqual(map[BONE_INDEX.head]!.worldPosition, { x: 2, y: 2, z: 0 });
    assert.equal(map[BONE_INDEX.spine], undefined);
  });
});
