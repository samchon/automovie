import type { IAutoMovieJointPose, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePairJointProjection } from "./preparePairJointProjection";

const JOINT: IAutoMovieJointPose = { bone: "leftLowerArm", flexion: 30, abduction: null, twist: null };
const Q: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("preparePairJointProjection", () => {
  test("returns the joint alone when no quaternion is requested, composing nothing", () => {
    let composed = 0;
    const pair = preparePairJointProjection(() => (++composed, Q));
    assert.equal(pair(JOINT, false), JOINT);
    assert.equal(composed, 0);
  });

  test("pairs the joint with a given quaternion, or composes one", () => {
    const given: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };
    const pair = preparePairJointProjection(() => Q);
    assert.deepEqual(pair(JOINT, true, given), { joint: JOINT, quaternion: given });
    assert.deepEqual(pair(JOINT, true), { joint: JOINT, quaternion: Q });
  });
});
