import type { IAutoMovieJointConstraint, IAutoMovieJointRotationFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { DEFAULT_JOINT_AXES } from "../joint-axes/DEFAULT_JOINT_AXES";
import { SWING_TWIST_RAYS } from "../swing-twist/SWING_TWIST_RAYS";
import { build } from "./build";

const BOX: IAutoMovieJointConstraint = {
  flexion: { min: -40, max: 40 },
  abduction: { min: -20, max: 20 },
  twist: { min: -10, max: 10 },
};
const JOINT: IAutoMovieJointRotationFrame = { axes: DEFAULT_JOINT_AXES };

describe("build", () => {
  test("gives one positive swing radius per ray, within half a turn", () => {
    const table = build(BOX, JOINT);
    assert.equal(table.length, SWING_TWIST_RAYS);
    for (const radius of table) assert.ok(radius > 0 && radius <= 180, `radius ${radius}`);
  });

  test("caps every ray at the swing-twist reach and leaves the rays below it", () => {
    const free = build(BOX, JOINT);
    const capped = build({ ...BOX, swingTwist: { twist: { min: -10, max: 10 }, reach: 25 } }, JOINT);
    assert.deepEqual([...capped], [...free].map((radius: number): number => Math.min(25, radius)));
  });
});
