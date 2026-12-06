import type { IAutoMovieJointPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import { prepareSpan } from "./prepareSpan";

const AXIS: IClinicalAxis = {
  read: (joint: IAutoMovieJointPose): number | null => joint.twist,
  moved: (joint: IAutoMovieJointPose, value: number): IAutoMovieJointPose => ({ ...joint, twist: value }),
  direction: () => ({ x: 0, y: 0, z: 1 }),
  clinical: (angle: number): number => angle,
  rig: (clinical: number | null): number | null => clinical,
  zero: 0,
  half: 180,
};
const HELD: IAutoMovieJointPose = { bone: "leftLowerArm", flexion: 20, abduction: null, twist: 5 };

function clamping(clamp: (joint: IAutoMovieJointPose) => IAutoMovieJointPose): IJointProjectionClamp {
  return { props: { clamp }, initial: clamp, nativeInitial: true, admit: (_clamp, joint) => joint, reference: HELD };
}

function twistWithin(min: number, max: number): (joint: IAutoMovieJointPose) => IAutoMovieJointPose {
  return (joint: IAutoMovieJointPose): IAutoMovieJointPose => ({
    ...joint,
    twist: joint.twist === null ? null : Math.max(min, Math.min(max, joint.twist)),
  });
}

describe("prepareSpan", () => {
  test("reads the clamp's admitted interval by pushing the axis to both extremes", () => {
    assert.deepEqual(prepareSpan(AXIS, clamping(twistWithin(-30, 50)))(HELD), [-30, 50]);
  });

  test("bounds an interval wider than a half turn each way", () => {
    assert.deepEqual(prepareSpan(AXIS, clamping(twistWithin(-1000, 1000)))(HELD), [-180, 180]);
  });

  test("has no span for an axis the clamp pins or empties", () => {
    assert.equal(prepareSpan(AXIS, clamping(twistWithin(10, 10)))(HELD), null);
    assert.equal(prepareSpan(AXIS, clamping((joint) => ({ ...joint, twist: null })))(HELD), null);
  });
});
