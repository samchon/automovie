import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSkeletonPoseResolution } from "./prepareSkeletonPoseResolution";
import { preparedSkeletonRest } from "./preparedSkeletonRest";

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

// hips(0,1) → spine(0,1) → head(2,0).
const BODY: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    link("hips", null, 0, 1),
    link("spine", "hips", 0, 1),
    link("head", "spine", 2, 0),
  ],
};

describe("preparedSkeletonRest", () => {
  test("reads every reachable bone at rest with no root", () => {
    assert.deepEqual(
      preparedSkeletonRest(prepareSkeletonPoseResolution(BODY)).map(
        ({ bone, worldPosition }) => [bone, worldPosition],
      ),
      [
        ["hips", { x: 0, y: 1, z: 0 }],
        ["spine", { x: 0, y: 2, z: 0 }],
        ["head", { x: 2, y: 2, z: 0 }],
      ],
    );
  });

  test("refuses a rig the engine did not prepare", () => {
    assert.throws(
      () => preparedSkeletonRest({ ...prepareSkeletonPoseResolution(BODY) }),
      /engine-prepared/,
    );
  });
});
