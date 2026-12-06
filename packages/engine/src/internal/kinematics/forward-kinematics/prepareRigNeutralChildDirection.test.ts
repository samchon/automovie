import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareRigNeutralChildDirection } from "./prepareRigNeutralChildDirection";
import { prepareSkeletonPoseResolution } from "./prepareSkeletonPoseResolution";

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

describe("prepareRigNeutralChildDirection", () => {
  test("binds on the rig's original readers and refuses a copied or rewired rig", () => {
    const rig = prepareSkeletonPoseResolution(BODY);
    assert.ok(prepareRigNeutralChildDirection(rig, "spine", "head"));
    assert.equal(prepareRigNeutralChildDirection({ ...rig }, "spine", "head"), undefined);
    const prepareBones = rig.prepareBones;
    rig.prepareBones = (names) => prepareBones(names);
    assert.equal(prepareRigNeutralChildDirection(rig, "spine", "head"), undefined);
  });
});
