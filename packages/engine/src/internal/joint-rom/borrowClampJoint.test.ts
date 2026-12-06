import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IClamp } from "./IClamp";
import type { IOwnedJointClamp } from "./IOwnedJointClamp";
import { borrowClampJoint } from "./borrowClampJoint";

describe("borrowClampJoint", (): void => {
  test("lends a clamp that is its own declared producer", (): void => {
    const clamp: { (joint: IAutoMovieJointPose): IAutoMovieJointPose; owned?: IOwnedJointClamp } = (
      joint: IAutoMovieJointPose,
    ): IAutoMovieJointPose => joint;
    clamp.owned = { producer: clamp, constraint: null };
    assert.equal(borrowClampJoint(clamp), clamp);
  });

  test("lends neither a copy of another clamp's declaration nor an undeclared callable", (): void => {
    const source: IClamp = (joint: IAutoMovieJointPose): IAutoMovieJointPose => joint;
    const copy: { (joint: IAutoMovieJointPose): IAutoMovieJointPose; owned?: IOwnedJointClamp } = (
      joint: IAutoMovieJointPose,
    ): IAutoMovieJointPose => joint;
    copy.owned = { producer: source, constraint: null };
    assert.equal(borrowClampJoint(copy), undefined);
    assert.equal(borrowClampJoint(source), undefined);
  });
});
