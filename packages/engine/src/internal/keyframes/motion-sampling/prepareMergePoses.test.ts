import type { IAutoMovieJointPose, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMergePoses } from "./prepareMergePoses";

function joint(bone: IAutoMovieJointPose["bone"], flexion: number): IAutoMovieJointPose {
  return { bone, flexion, abduction: null, twist: null };
}

describe("prepareMergePoses", () => {
  const merge = prepareMergePoses();
  const root: IAutoMovieTransform = {
    translation: { x: 1, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };

  test("lets a later pose replace a bone in its first place and the last set root win", () => {
    assert.deepEqual(
      merge([
        { skeleton: "human", root: null, joints: [joint("neck", 1), joint("head", 2)] },
        { skeleton: "other", root, joints: [joint("neck", 3)] },
        { skeleton: "other", root: null, joints: [joint("hips", 4)] },
      ]),
      {
        skeleton: "human",
        root,
        joints: [joint("neck", 3), joint("head", 2), joint("hips", 4)],
      },
    );
  });

  test("refuses no poses", () => {
    assert.throws(() => merge([]), { message: "merge poses must not be empty" });
  });
});
