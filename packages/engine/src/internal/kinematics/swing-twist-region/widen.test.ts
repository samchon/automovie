import type { IAutoMovieJointConstraint, IAutoMovieJointRotationFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { DEFAULT_JOINT_AXES } from "../joint-axes/DEFAULT_JOINT_AXES";
import { SWING_TWIST_RAYS } from "../swing-twist/SWING_TWIST_RAYS";
import { widen } from "./widen";

const WIDTH: number = 360 / SWING_TWIST_RAYS;
const JOINT: IAutoMovieJointRotationFrame = { axes: DEFAULT_JOINT_AXES };

function constraint(twist: IAutoMovieJointConstraint["twist"]): IAutoMovieJointConstraint {
  return { flexion: null, abduction: null, twist };
}

// A level table of 10 with a spike of 50 on ray 0.
function spiked(): Float64Array {
  const table = new Float64Array(SWING_TWIST_RAYS).fill(10);
  table[0] = 50;
  return table;
}

describe("widen", () => {
  test("spreads each ray over the rays the twist range turns it through", () => {
    const turned = widen(spiked(), constraint({ min: 0, max: 2 * WIDTH }), JOINT);
    assert.deepEqual([turned[0], turned[1], turned[2], turned[3], turned[SWING_TWIST_RAYS - 1]], [50, 50, 50, 10, 10]);
  });

  test("turns the other way for a negative twist range", () => {
    const turned = widen(spiked(), constraint({ min: -WIDTH, max: 0 }), JOINT);
    assert.deepEqual([turned[SWING_TWIST_RAYS - 1], turned[0], turned[1]], [50, 50, 10]);
  });

  test("levels the table at its greatest radius for a full turn of twist", () => {
    assert.deepEqual([...widen(spiked(), constraint({ min: -180, max: 180 }), JOINT)], new Array(SWING_TWIST_RAYS).fill(50));
  });

  test("keeps the table without a twist range or for a flexion-first or distal twist", () => {
    const table = spiked();
    assert.equal(widen(table, constraint(null), JOINT), table);
    assert.equal(widen(table, constraint({ min: 0, max: 90 }), { axes: { ...DEFAULT_JOINT_AXES, rotationOrder: "flexion-abduction-twist" } }), table);
    assert.equal(widen(table, constraint({ min: 0, max: 90 }), { axes: { ...DEFAULT_JOINT_AXES, twistPlacement: "distal" } }), table);
  });
});
