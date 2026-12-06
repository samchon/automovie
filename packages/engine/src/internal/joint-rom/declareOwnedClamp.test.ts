import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieJointConstraint, IAutoMovieJointPose } from "@automovie/interface";

import type { IClamp } from "./IClamp";
import { declareOwnedClamp } from "./declareOwnedClamp";

describe("declareOwnedClamp", (): void => {
  test("returns the same callable, declared as its own producer of the constraint", (): void => {
    const constraint: IAutoMovieJointConstraint = { flexion: { min: -10, max: 10 }, abduction: null, twist: null };
    const clamp: IClamp = (joint: IAutoMovieJointPose): IAutoMovieJointPose => joint;
    const declared: IClamp = declareOwnedClamp(clamp, constraint);
    assert.equal(declared, clamp);
    assert.equal(declared.owned?.producer, clamp);
    assert.equal(declared.owned?.constraint, constraint);
    assert.equal(Object.isFrozen(declared.owned), true);
  });
});
