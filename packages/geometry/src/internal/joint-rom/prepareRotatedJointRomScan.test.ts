import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointAxes, IAutoMovieJointConstraint, IAutoMovieQuaternion } from "@automovie/interface";

import { prepareRotatedJointRomScan } from "./prepareRotatedJointRomScan";

const prepareSwingTwistRange = AutoMovieGeometryKinematicsOperations.prepareSwingTwistRange;

const AXES: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
// A 45 degree circular reach with twist held to 15 degrees either way.
const RANGE: IAutoMovieJointConstraint = {
  flexion: { min: -90, max: 90 },
  abduction: { min: -90, max: 90 },
  twist: { min: -180, max: 180 },
  swingTwist: { twist: { min: -15, max: 15 }, reach: 45 },
};
const RIG = prepareSwingTwistRange("leftUpperArm", { axes: AXES }, RANGE);

// An x swing after a z twist: the swung z direction does not depend on the twist.
function rotation(swing: number, twist: number): IAutoMovieQuaternion {
  const f: number = (swing * Math.PI) / 360;
  const t: number = (twist * Math.PI) / 360;
  return { x: Math.sin(f) * Math.cos(t), y: -Math.sin(f) * Math.sin(t), z: Math.cos(f) * Math.sin(t), w: Math.cos(f) * Math.cos(t) };
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-8, `expected ${expected}, received ${actual}`);
}

describe("prepareRotatedJointRomScan", () => {
  test("sums the swing and twist overshoot of a rotation", () => {
    const scan = prepareRotatedJointRomScan("leftUpperArm", RANGE, RIG)!;
    near(scan(rotation(22.5, 10)), 0);
    // 15 past the reach and 5 past the twist.
    near(scan(rotation(60, 20)), 20);
  });

  test("has no rotated scan without a swing-twist range", () => {
    assert.equal(prepareRotatedJointRomScan("leftUpperArm", null), null);
    assert.equal(prepareRotatedJointRomScan("leftUpperArm", { flexion: null, abduction: null, twist: null }), null);
  });
});
