import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { prepareSkeletonRig } from "./prepareSkeletonRig";
import { preparePoseDemand } from "./preparePoseDemand";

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

describe("preparePoseDemand", () => {
  test("closes a demand over its ancestors, ascending, and marks the needed rows", () => {
    // Rows: hips 0, leftHand 1, spine 2, head 3.
    const demand: IPreparedPoseDemand = preparePoseDemand(rigOf(), ["head"]);
    assert.deepEqual(demand.rows, [3]);
    assert.deepEqual(demand.closure, [0, 2, 3]);
    assert.deepEqual(demand.needed, [true, false, true, true]);
  });

  test("leaves the closure open when every row is demanded or nothing is named", () => {
    const rig: IPreparedSkeletonRig = rigOf();
    for (const demand of [
      preparePoseDemand(rig),
      preparePoseDemand(rig, ["head", "leftHand", "spine", "hips"]),
    ]) {
      assert.deepEqual(demand.rows, [0, 1, 2, 3]);
      assert.equal(demand.closure, undefined);
      assert.equal(demand.needed, undefined);
    }
  });

  test("drops unreachable and repeated names", () => {
    const demand: IPreparedPoseDemand = preparePoseDemand(rigOf(), [
      "jaw",
      "leftHand",
      "leftHand",
    ]);
    assert.deepEqual(demand.rows, [1]);
    assert.deepEqual(demand.closure, [0, 1]);
  });
});
