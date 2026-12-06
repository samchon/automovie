import type { IAutoMovieJointConstraint, IAutoMovieJointRotationFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { DEFAULT_JOINT_AXES } from "../joint-axes/DEFAULT_JOINT_AXES";
import { prepareSwingTwistRegion } from "./prepareSwingTwistRegion";

const BOX: IAutoMovieJointConstraint = {
  flexion: { min: -40, max: 40 },
  abduction: { min: -20, max: 20 },
  twist: { min: -10, max: 10 },
};
const JOINT: IAutoMovieJointRotationFrame = { axes: DEFAULT_JOINT_AXES };

describe("prepareSwingTwistRegion", () => {
  test("keeps the constraint and records the table's greatest radius", () => {
    const region = prepareSwingTwistRegion(BOX, JOINT);
    assert.equal(region.constraint, BOX);
    let greatest: number = -Infinity;
    for (const radius of region.table) if (radius > greatest) greatest = radius;
    assert.equal(region.greatest, greatest);
  });

  test("reads a reach cap into the greatest radius", () => {
    const region = prepareSwingTwistRegion({ ...BOX, swingTwist: { twist: { min: -10, max: 10 }, reach: 5 } }, JOINT);
    assert.equal(region.greatest, 5);
  });
});
