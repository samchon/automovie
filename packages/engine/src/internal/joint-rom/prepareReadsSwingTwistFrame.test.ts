import type { IAutoMovieJointAxes, IAutoMovieJointRotationFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareReadsSwingTwistFrame } from "./prepareReadsSwingTwistFrame";

const UNIT: IAutoMovieJointAxes = { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 0, y: 1, z: 0 } };
// The joint declares unnormalized axes and a flexion frame.
const JOINT: IAutoMovieJointRotationFrame = {
  axes: { flexion: { x: 3, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 2 }, twist: { x: 0, y: 5, z: 0 } },
  frame: { flexion: { sign: -1, neutral: 10 } },
};

describe("prepareReadsSwingTwistFrame", () => {
  const reads = prepareReadsSwingTwistFrame(JOINT);

  test("matches the joint's normalized axes and an equal frame", () => {
    assert.equal(reads(UNIT, { flexion: { sign: -1, neutral: 10 } }), true);
  });

  test("refuses a different axis, twist placement or rotation order", () => {
    assert.equal(reads({ ...UNIT, twist: { x: 0, y: -1, z: 0 } }, JOINT.frame), false);
    assert.equal(reads({ ...UNIT, twistPlacement: "distal" }, JOINT.frame), false);
    assert.equal(reads({ ...UNIT, rotationOrder: "flexion-abduction-twist" }, JOINT.frame), false);
  });

  test("refuses a frame whose axis differs, is missing or is added", () => {
    assert.equal(reads(UNIT, { flexion: { sign: 1, neutral: 10 } }), false);
    assert.equal(reads(UNIT, undefined), false);
    assert.equal(reads(UNIT, { flexion: { sign: -1, neutral: 10 }, twist: { sign: 1, neutral: 0 } }), false);
  });
});
