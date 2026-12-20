import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometrySkeletonBonesOperations } from "../../../operations/AutoMovieGeometrySkeletonBonesOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
const createIdentityArticulations = SharedKinematics.createIdentityArticulations;
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { preparePoseDemand } from "./preparePoseDemand";
import { prepareReadPreparedPoseBones } from "./prepareReadPreparedPoseBones";
import { prepareSkeletonRig } from "./prepareSkeletonRig";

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
  return prepareSkeletonRig(skeleton, undefined, undefined, indexSkeletonTopology(skeleton));
}

describe("prepareReadPreparedPoseBones", () => {
  const rig: IPreparedSkeletonRig = rigOf();
  const read = prepareReadPreparedPoseBones(rig, preparePoseDemand(rig, ["head", "leftHand"]));

  test("composes articulations and lists the demanded bones in row order", () => {
    const listed = read.list(createIdentityArticulations(4), null);
    assert.deepEqual(listed.map(({ bone }) => bone), ["leftHand", "head"]);
    assert.deepEqual(listed[1]!.worldPosition, { x: 2, y: 2, z: 0 });
  });

  test("maps the demanded bones by canonical index and carries the root", () => {
    const map = read.map(createIdentityArticulations(4), {
      translation: { x: 1, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
    assert.deepEqual(map[BONE_INDEX.head]!.worldPosition, { x: 3, y: 2, z: 0 });
    assert.equal(map[BONE_INDEX.spine], undefined);
  });
});
