import type { IAutoMovieJointConstraint, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { prepareBoxLeastSwivels } from "./prepareBoxLeastSwivels";

const BOX: IAutoMovieJointConstraint = {
  flexion: { min: -10, max: 10 },
  abduction: { min: -10, max: 10 },
  twist: { min: -30, max: 30 },
};

// A swivel turns the joint about the default twist axis, +y.
function yaw(angle: number): IAutoMovieQuaternion {
  return { x: 0, y: Math.sin((angle * Math.PI) / 360), z: 0, w: Math.cos((angle * Math.PI) / 360) };
}

describe("prepareBoxLeastSwivels", () => {
  test("has no least swivels on an unconstrained joint", () => {
    assert.equal(prepareBoxLeastSwivels({ basis: DEFAULT_JOINT_AXES, constraint: null })(yaw), null);
  });

  test("leaves a swing-twist range to its own chart", () => {
    const ranged: IAutoMovieJointConstraint = { ...BOX, swingTwist: { twist: { min: -15, max: 15 }, reach: 45 } };
    assert.equal(prepareBoxLeastSwivels({ basis: DEFAULT_JOINT_AXES, constraint: ranged })(yaw), null);
  });

  test("finds no least swivel when no reading leaves the box", () => {
    // A yaw keeps flexion and abduction at 0, inside 10 degrees, and a full
    // twist range bounds nothing; with no swing cone, no bound is violated.
    const open: IAutoMovieJointConstraint = { ...BOX, twist: { min: -180, max: 180 } };
    assert.deepEqual(prepareBoxLeastSwivels({ basis: DEFAULT_JOINT_AXES, constraint: open })(yaw), []);
  });
});
