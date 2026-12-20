import { AutoMovieGeometryRigOperations as Rig } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IJointClamp } from "./IJointClamp";
import { prepareReadJointProjectionClamp } from "./prepareReadJointProjectionClamp";

const JOINT: IAutoMovieJointPose = { bone: "leftLowerArm", flexion: 140, abduction: null, twist: 5 };
const LIMIT = { flexion: { min: 0, max: 120 }, abduction: null, twist: null };

function bend(joint: IAutoMovieJointPose): IAutoMovieJointPose {
  return { ...joint, flexion: Math.min(120, joint.flexion ?? 0) };
}

describe("prepareReadJointProjectionClamp", () => {
  test("calls a native clamp directly and returns its pose", () => {
    const shown: IAutoMovieJointPose = { ...JOINT, flexion: 120 };
    const native: IJointClamp = Rig.declareOwnedClamp((): IAutoMovieJointPose => shown, LIMIT);
    const admit = prepareReadJointProjectionClamp({ props: { clamp: bend }, initial: bend, nativeInitial: false });
    assert.equal(admit(native, JOINT), shown);
  });

  test("calls a foreign clamp on the props and copies only the clinical fields", () => {
    const props = { clamp: bend };
    let receiver: unknown;
    const foreign = function (this: unknown, joint: IAutoMovieJointPose): IAutoMovieJointPose {
      receiver = this;
      return Object.assign(bend(joint), { extra: true });
    };
    const admit = prepareReadJointProjectionClamp({ props, initial: bend, nativeInitial: false });
    assert.deepEqual(admit(foreign, JOINT), { bone: "leftLowerArm", flexion: 120, abduction: null, twist: 5 });
    assert.equal(receiver, props);
  });

  test("trusts the recorded nativeness of the initial clamp", () => {
    const shown: IAutoMovieJointPose = { ...JOINT, flexion: 0 };
    const initial: IJointClamp = (): IAutoMovieJointPose => shown;
    assert.equal(prepareReadJointProjectionClamp({ props: { clamp: initial }, initial, nativeInitial: true })(initial, JOINT), shown);
    assert.notEqual(prepareReadJointProjectionClamp({ props: { clamp: initial }, initial, nativeInitial: false })(initial, JOINT), shown);
  });
});
