import type { IAutoMovieJointPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";
import { prepareKept } from "./prepareKept";

const AXIS: IClinicalAxis = {
  read: (joint: IAutoMovieJointPose): number | null => joint.twist,
  moved: (joint: IAutoMovieJointPose, value: number): IAutoMovieJointPose => ({ ...joint, twist: value }),
  direction: () => ({ x: 0, y: 0, z: 1 }),
  clinical: (angle: number): number => angle,
  rig: (clinical: number | null): number | null => clinical,
  zero: 0,
  half: 180,
};

function joint(twist: number | null): IAutoMovieJointPose {
  return { bone: "leftLowerArm", flexion: null, abduction: null, twist };
}

describe("prepareKept", () => {
  test("keeps the reading within a nanodegree and reads null as the axis zero", () => {
    const kept = prepareKept(AXIS);
    assert.equal(kept(joint(10), joint(10 + 1e-10)), true);
    assert.equal(kept(joint(null), joint(0)), true);
    assert.equal(kept(joint(10), joint(10.001)), false);
  });
});
