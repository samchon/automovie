import type { IAutoMovieJointAxes, IAutoMovieSkeleton } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMANOID_REST_FRAMES } from "../../humanoid-rom/HUMANOID_REST_FRAMES";
import { HUMANOID_JOINT_AXES } from "../joint-axes/HUMANOID_JOINT_AXES";
import { swingTwistRangeOf } from "./swingTwistRangeOf";

describe("swingTwistRangeOf", () => {
  test("reads the humanoid axes and rest frame without a skeleton", () => {
    const frame = swingTwistRangeOf("leftUpperArm")!;
    assert.equal(frame.axes, HUMANOID_JOINT_AXES.leftUpperArm);
    assert.equal(frame.frame, HUMANOID_REST_FRAMES.leftUpperArm);
  });

  test("prefers the axes a skeleton declares for the bone", () => {
    const axes: IAutoMovieJointAxes = { flexion: { x: 0, y: 0, z: 1 }, abduction: { x: 1, y: 0, z: 0 }, twist: { x: 0, y: 1, z: 0 } };
    const skeleton: IAutoMovieSkeleton = {
      id: "arm",
      bones: [
        {
          bone: "leftUpperArm",
          parent: null,
          rest: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
          constraint: null,
          axes,
        },
      ],
    };
    assert.deepEqual(swingTwistRangeOf("leftUpperArm", skeleton)!.axes, axes);
  });
});
