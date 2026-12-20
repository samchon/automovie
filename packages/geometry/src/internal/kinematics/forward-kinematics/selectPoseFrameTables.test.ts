import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IPoseFrameSelection } from "./IPoseFrameSelection";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { prepareSkeletonRig } from "./prepareSkeletonRig";
import { selectPoseFrameTables } from "./selectPoseFrameTables";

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

describe("selectPoseFrameTables", () => {
  test("packs a closure into consecutive slots and remaps its parents", () => {
    // Closure hips 0, spine 2, head 3 → slots 0, 1, 2.
    const selection: IPoseFrameSelection = selectPoseFrameTables(
      rigOf().tables,
      [0, 2, 3],
    );
    assert.equal(selection.tables.count, 3);
    assert.deepEqual(selection.tables.names, ["hips", "spine", "head"]);
    assert.deepEqual([...selection.tables.parents], [-1, 0, 1]);
    assert.deepEqual([...selection.tables.offsets], [0, 1, 0, 0, 1, 0, 2, 0, 0]);
    assert.deepEqual([...selection.tables.rests], [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]);
    assert.equal(selection.slots[2], 1);
    assert.equal(selection.slots[3], 2);
  });
});
