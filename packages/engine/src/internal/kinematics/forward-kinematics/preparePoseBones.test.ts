import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { createIdentityArticulations } from "./createIdentityArticulations";
import { indexSkeletonTopology } from "./indexSkeletonTopology";
import { prepareComposePreparedPose } from "./prepareComposePreparedPose";
import { preparePoseBones } from "./preparePoseBones";
import { prepareReadPreparedPose } from "./prepareReadPreparedPose";
import { prepareSkeletonRig } from "./prepareSkeletonRig";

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

describe("preparePoseBones", () => {
  const rig: IPreparedSkeletonRig = rigOf();
  const reading = prepareReadPreparedPose(rig)(prepareComposePreparedPose(rig)(createIdentityArticulations(4), null));

  test("reads only the requested bones from its rig's reading", () => {
    const bones = preparePoseBones(rig, ["head"]).read(reading);
    assert.deepEqual(bones[BONE_INDEX.head]!.worldPosition, { x: 2, y: 2, z: 0 });
    assert.equal(bones[BONE_INDEX.leftHand], undefined);
  });

  test("refuses a reading of another rig or one it did not prepare", () => {
    const other: IPreparedSkeletonRig = rigOf();
    const foreign = prepareReadPreparedPose(other)(prepareComposePreparedPose(other)(createIdentityArticulations(4), null));
    assert.throws(() => preparePoseBones(rig, ["head"]).read(foreign), /needs its own rig reading/);
    assert.throws(() => preparePoseBones(rig, ["head"]).read({ ...reading }), /needs its own rig reading/);
  });
});
