import type { AutoMovieClinicalAxis, IAutoMovieJointPose, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareScore } from "./prepareScore";

const JOINT: IAutoMovieJointPose = { bone: "leftLowerArm", flexion: 40, abduction: null, twist: null };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareScore", () => {
  test("scores the normalized composition against the local rotation and keeps the raw one", () => {
    // (0, 0, 0, 2) normalizes to the identity, which aligns fully with an identity local.
    const candidate = prepareScore(() => ({ x: 0, y: 0, z: 0, w: 2 }))(IDENTITY, JOINT, 3);
    assert.equal(candidate.value, 1);
    assert.ok(candidate.error > 0 && candidate.error < 1e-12);
    assert.deepEqual(candidate.quaternion, { x: 0, y: 0, z: 0, w: 2 });
    assert.equal(candidate.joint, JOINT);
    assert.equal(candidate.distance, 3);
  });

  test("scores a composition orthogonal to the local rotation as zero", () => {
    assert.equal(prepareScore(() => ({ x: 0, y: 3, z: 0, w: 0 }))(IDENTITY, JOINT, 0).value, 0);
  });

  test("composes the given joint", () => {
    const seen: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>[] = [];
    prepareScore((joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>) => {
      seen.push(joint);
      return IDENTITY;
    })(IDENTITY, JOINT, 0);
    assert.deepEqual(seen, [JOINT]);
  });
});
