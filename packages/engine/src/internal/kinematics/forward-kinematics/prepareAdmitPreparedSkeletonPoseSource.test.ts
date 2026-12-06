import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareAdmitPreparedSkeletonPoseSource } from "./prepareAdmitPreparedSkeletonPoseSource";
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

describe("prepareAdmitPreparedSkeletonPoseSource", () => {
  test("admits a pose on the original rig and declines a copied rig without reading it", () => {
    const rig = prepareSkeletonPoseResolution(BODY);
    const pose = { skeleton: BODY.id, joints: [], root: null };
    assert.equal(prepareAdmitPreparedSkeletonPoseSource(rig)(pose), true);
    assert.equal(prepareAdmitPreparedSkeletonPoseSource({ ...rig })(pose), false);
  });

  test("lets the rig's joint refusal escape", () => {
    const rig = prepareSkeletonPoseResolution(BODY, undefined, {
      spine: { flexion: { sign: 1, neutral: 0 } },
    });
    const bad = {
      [Symbol.toPrimitive](): never {
        throw new RangeError("bad angle");
      },
    } as unknown as number;
    assert.throws(
      () =>
        prepareAdmitPreparedSkeletonPoseSource(rig)({
          skeleton: BODY.id,
          root: null,
          joints: [{ bone: "spine", flexion: bad, abduction: null, twist: null }],
        }),
      /bad angle/,
    );
  });
});
