import type { IAutoMovieJointPose, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareComposition } from "./prepareComposition";

const H: number = Math.SQRT1_2;
const JOINT: IAutoMovieJointPose = { bone: "leftLowerArm", flexion: 90, abduction: null, twist: null };

describe("prepareComposition", () => {
  test("composes the joint and scores 1 - |dot| against the local rotation", () => {
    const quarter: IAutoMovieQuaternion = { x: H, y: 0, z: 0, w: H };
    const compose = prepareComposition(() => quarter);
    const same = compose(quarter)(JOINT);
    assert.equal(same.joint, JOINT);
    assert.equal(same.quaternion, quarter);
    assert.ok(Math.abs(same.error) <= 1e-15);
    // Against the identity, |dot| = cos 45.
    assert.ok(Math.abs(compose({ x: 0, y: 0, z: 0, w: 1 })(JOINT).error - (1 - H)) <= 1e-15);
  });
});
