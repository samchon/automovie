import type { IAutoMovieJointPose, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import { prepareJointProjectionScores } from "./prepareJointProjectionScores";

// The twist turns the joint about +z.
function compose(joint: Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">): IAutoMovieQuaternion {
  const half: number = ((joint.twist ?? 0) * Math.PI) / 360;
  return { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) };
}

const REFERENCE: IAutoMovieJointPose = { bone: "leftLowerArm", flexion: null, abduction: null, twist: 0 };
const PASS: IJointClamp = (joint: IAutoMovieJointPose): IAutoMovieJointPose => joint;
const CLAMP: IJointProjectionClamp = { props: { clamp: PASS }, initial: PASS, nativeInitial: true, admit: (clamp, joint) => clamp(joint), reference: REFERENCE };

describe("prepareJointProjectionScores", () => {
  const score = prepareJointProjectionScores(["twist"], compose, undefined);

  test("keeps the candidate whose rotation best matches the local target", () => {
    const local: IAutoMovieQuaternion = compose({ flexion: null, abduction: null, twist: 60 });
    const best = score(local, REFERENCE, [30, 0, 60, 0, 90, 0], CLAMP, false) as IAutoMovieJointPose;
    assert.equal(best.twist, 60);
  });

  test("returns the chosen joint with a copy of its rotation when requested", () => {
    const local: IAutoMovieQuaternion = compose({ flexion: null, abduction: null, twist: 60 });
    const projection = score(local, REFERENCE, [60, 0], CLAMP, true);
    assert.ok("quaternion" in projection);
    assert.equal(projection.joint.twist, 60);
    assert.deepEqual(projection.quaternion, local);
  });

  test("prefers the candidate nearest the reference among equal scores", () => {
    // A full turn composes the antipodal quaternion, which scores the same as the identity.
    const best = score({ x: 0, y: 0, z: 0, w: 1 }, REFERENCE, [360, 0], CLAMP, false) as IAutoMovieJointPose;
    assert.equal(best, REFERENCE);
  });

  test("scores each admitted pose once", () => {
    let calls = 0;
    const counted = prepareJointProjectionScores(["twist"], (joint) => {
      ++calls;
      return compose(joint);
    }, undefined);
    counted({ x: 0, y: 0, z: 0, w: 1 }, REFERENCE, [30, 0, 30, 0, 0, 0], CLAMP, false);
    assert.equal(calls, 2);
  });
});
