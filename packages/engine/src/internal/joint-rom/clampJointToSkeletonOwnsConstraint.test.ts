import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieJointConstraint, IAutoMovieJointPose } from "@automovie/interface";

import type { IClamp } from "./IClamp";
import type { IOwnedJointClamp } from "./IOwnedJointClamp";
import { clampJointToSkeletonOwnsConstraint } from "./clampJointToSkeletonOwnsConstraint";

const constraint: IAutoMovieJointConstraint = { flexion: { min: -10, max: 10 }, abduction: null, twist: null };

function owning(producer: (self: IClamp) => IClamp, declared: IAutoMovieJointConstraint): IClamp {
  const clamp: { (joint: IAutoMovieJointPose): IAutoMovieJointPose; owned?: IOwnedJointClamp } = (
    joint: IAutoMovieJointPose,
  ): IAutoMovieJointPose => joint;
  clamp.owned = { producer: producer(clamp), constraint: declared };
  return clamp;
}

describe("clampJointToSkeletonOwnsConstraint", (): void => {
  test("is true only for the producer itself and the same constraint object", (): void => {
    assert.equal(clampJointToSkeletonOwnsConstraint(owning((self: IClamp): IClamp => self, constraint), constraint), true);
    assert.equal(clampJointToSkeletonOwnsConstraint(owning((self: IClamp): IClamp => self, constraint), { ...constraint }), false);
  });

  test("is false for a callable carrying another producer's declaration or none", (): void => {
    const other: IClamp = (joint: IAutoMovieJointPose): IAutoMovieJointPose => joint;
    assert.equal(clampJointToSkeletonOwnsConstraint(owning((): IClamp => other, constraint), constraint), false);
    assert.equal(clampJointToSkeletonOwnsConstraint(other, constraint), false);
  });
});
