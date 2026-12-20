import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { prepareSkeletonRig } from "./prepareSkeletonRig";
import { preparePoseBoneDemand } from "./preparePoseBoneDemand";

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

describe("preparePoseBoneDemand", () => {
  test("returns the named reachable rows ascending, once each", () => {
    assert.deepEqual(
      preparePoseBoneDemand(rigOf(), ["head", "jaw", "hips", "head"]),
      [0, 3],
    );
  });

  test("returns every row without names and none for an empty list", () => {
    const rig: IPreparedSkeletonRig = rigOf();
    assert.deepEqual(preparePoseBoneDemand(rig), [0, 1, 2, 3]);
    assert.deepEqual(preparePoseBoneDemand(rig, []), []);
  });
});
