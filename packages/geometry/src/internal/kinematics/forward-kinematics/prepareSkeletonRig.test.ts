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
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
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
  return prepareSkeletonRig(
    skeleton,
    undefined,
    undefined,
    indexSkeletonTopology(skeleton),
  );
}

describe("prepareSkeletonRig", () => {
  test("orders reachable bones depth first from each root, parents before children", () => {
    const rig: IPreparedSkeletonRig = rigOf();
    // hips' children come in declaration order: leftHand, then spine → head.
    assert.deepEqual(rig.tables.names, ["hips", "leftHand", "spine", "head"]);
    assert.deepEqual([...rig.tables.parents], [-1, 0, 0, 2]);
    assert.deepEqual([...rig.tables.spans], [4, 1, 2, 1]);
    assert.deepEqual([...rig.tables.offsets], [0, 1, 0, -3, 0, 0, 0, 1, 0, 2, 0, 0]);
  });

  test("maps canonical bones to rows and back, with -1 for an unreachable bone", () => {
    const rig: IPreparedSkeletonRig = rigOf();
    assert.equal(rig.rows[BONE_INDEX.head], 3);
    assert.equal(rig.rows[BONE_INDEX.jaw], -1);
    assert.deepEqual(
      [...rig.bones],
      [BONE_INDEX.hips, BONE_INDEX.leftHand, BONE_INDEX.spine, BONE_INDEX.head],
    );
    assert.equal(rig.joints[BONE_INDEX.jaw]!.row, -1);
    assert.equal(rig.unnamed.row, -1);
  });

  test("captures the rest geometry, so later edits of the skeleton change nothing", () => {
    const skeleton: IAutoMovieSkeleton = structuredClone(BODY);
    const rig: IPreparedSkeletonRig = rigOf(skeleton);
    skeleton.bones[0]!.rest.translation.x = 99;
    assert.equal(rig.tables.offsets[9], 2);
  });

  test("refuses a malformed declared axis basis while preparing", () => {
    const skeleton: IAutoMovieSkeleton = structuredClone(BODY);
    skeleton.bones[3]!.axes = {
      flexion: { x: 1, y: 0, z: 0 },
      abduction: { x: 1, y: 0, z: 0 },
      twist: { x: 0, y: 1, z: 0 },
    };
    assert.throws(() => rigOf(skeleton));
  });
});
