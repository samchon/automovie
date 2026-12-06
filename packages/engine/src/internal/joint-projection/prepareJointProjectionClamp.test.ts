import type { IAutoMovieJointPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { declareOwnedClamp } from "../joint-rom/declareOwnedClamp";
import { prepareJointProjectionClamp } from "./prepareJointProjectionClamp";

const RAW: IAutoMovieJointPose = { bone: "leftLowerArm", flexion: 140, abduction: null, twist: 5 };

function bend(joint: IAutoMovieJointPose): IAutoMovieJointPose {
  return { ...joint, flexion: Math.min(120, joint.flexion ?? 0) };
}

describe("prepareJointProjectionClamp", () => {
  test("records a native clamp and admits the raw pose as the reference", () => {
    const clamp = declareOwnedClamp(bend, { flexion: { min: 0, max: 120 }, abduction: null, twist: null });
    const props = { clamp };
    const record = prepareJointProjectionClamp(props)(RAW);
    assert.equal(record.props, props);
    assert.equal(record.initial, clamp);
    assert.equal(record.nativeInitial, true);
    assert.deepEqual(record.reference, { ...RAW, flexion: 120 });
    assert.deepEqual(record.admit(clamp, { ...RAW, flexion: 200 }), { ...RAW, flexion: 120 });
  });

  test("records a foreign clamp as not native and copies its reference", () => {
    const clamp = (joint: IAutoMovieJointPose): IAutoMovieJointPose => Object.assign(bend(joint), { note: "foreign" });
    const record = prepareJointProjectionClamp({ clamp })(RAW);
    assert.equal(record.nativeInitial, false);
    assert.deepEqual(record.reference, { ...RAW, flexion: 120 });
  });

  test("reads the props' clamp at each call", () => {
    const props = { clamp: bend };
    const prepare = prepareJointProjectionClamp(props);
    props.clamp = (joint: IAutoMovieJointPose): IAutoMovieJointPose => ({ ...joint, flexion: 0 });
    assert.equal(prepare(RAW).reference.flexion, 0);
  });
});
