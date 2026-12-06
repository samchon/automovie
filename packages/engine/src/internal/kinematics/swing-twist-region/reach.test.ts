import type { IAutoMovieJointConstraint, IAutoMovieJointRotationFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { DEFAULT_JOINT_AXES } from "../joint-axes/DEFAULT_JOINT_AXES";
import { SWING_TWIST_RAYS } from "../swing-twist/SWING_TWIST_RAYS";
import { reach } from "./reach";

const BOX: IAutoMovieJointConstraint = {
  flexion: { min: -60, max: 60 },
  abduction: { min: -30, max: 30 },
  twist: { min: -10, max: 10 },
};
const JOINT: IAutoMovieJointRotationFrame = { axes: DEFAULT_JOINT_AXES };

function extremes(table: Float64Array): [number, number] {
  return [Math.min(...table), Math.max(...table)];
}

describe("reach", () => {
  test("reaches the abduction limit on the abduction rays and the box corner at most", () => {
    const table = reach(BOX, JOINT);
    assert.equal(table.length, SWING_TWIST_RAYS);
    const [least, most] = extremes(table);
    assert.ok(Math.abs(least - 30) <= 1e-3, `least ${least}`);
    // The flexion ray reaches 60; the corner's direction lies acos(cos 60 cos 30) = 64.34 from rest.
    assert.ok(most >= 60 - 1e-3 && most <= 64.35, `most ${most}`);
  });

  test("reads the same box with the swing axes exchanged for the flexion-first order", () => {
    const [least, most] = extremes(reach(BOX, { axes: { ...DEFAULT_JOINT_AXES, rotationOrder: "flexion-abduction-twist" } }));
    assert.ok(Math.abs(least - 30) <= 1e-3, `least ${least}`);
    assert.ok(most >= 60 - 1e-3 && most <= 64.35, `most ${most}`);
  });

  test("stops each ray at the swing cone", () => {
    const [least, most] = extremes(reach({ ...BOX, swingDeg: 40 }, JOINT));
    assert.ok(Math.abs(least - 30) <= 1e-3, `least ${least}`);
    // The flexion ray's swing is its flexion, so it stops at the cone.
    assert.ok(Math.abs(most - 40) <= 1e-3, `most ${most}`);
  });
});
