import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

type IPoseFrames = SharedKinematics.IPoseFrames;
const createIdentityArticulations = SharedKinematics.createIdentityArticulations;
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { prepareSkeletonRig } from "./prepareSkeletonRig";
import { prepareComposePreparedPose } from "./prepareComposePreparedPose";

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

describe("prepareComposePreparedPose", () => {
  test("composes rest frames at the origin with the identity root when none is given", () => {
    const frames: IPoseFrames = prepareComposePreparedPose(rigOf())(
      createIdentityArticulations(4),
      null,
    );
    // hips (0,1,0), leftHand (-3,1,0), spine (0,2,0), head (2,2,0).
    assert.deepEqual([...frames.position], [0, 1, 0, -3, 1, 0, 0, 2, 0, 2, 2, 0]);
  });

  test("places the whole chain under the supplied root translation", () => {
    const frames: IPoseFrames = prepareComposePreparedPose(rigOf())(
      createIdentityArticulations(4),
      {
        translation: { x: 5, y: 0, z: -1 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    );
    assert.deepEqual([...frames.position.slice(9, 12)], [7, 2, -1]);
  });
});
