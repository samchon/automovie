import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSwingTwistRadius } from "./prepareSwingTwistRadius";
import { prepareSwingTwistRange } from "./prepareSwingTwistRange";

const RANGE: IAutoMovieJointConstraint = {
  flexion: { min: -90, max: 90 },
  abduction: { min: -90, max: 90 },
  twist: { min: -180, max: 180 },
  swingTwist: { twist: { min: -15, max: 15 }, reach: 45 },
};

describe("prepareSwingTwistRadius", () => {
  test("interpolates the table's rays linearly, across the seam at azimuth 0", () => {
    const rig = prepareSwingTwistRange(
      "leftUpperArm",
      { axes: { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 1, z: 0 }, twist: { x: 0, y: 0, z: 1 } } },
      RANGE,
    );
    const table: Float64Array = new Float64Array(rig.region.table.length).fill(30);
    table[0] = 60;
    table[1] = 20;
    const radius = prepareSwingTwistRadius({ ...rig, region: { ...rig.region, table } });
    // Half a ray step: halfway from 60 to 20, and from 60 back to the last ray's 30.
    const halfStep: number = 180 / table.length;
    assert.equal(radius(0), 60);
    assert.ok(Math.abs(radius(halfStep) - 40) <= 1e-8);
    assert.ok(Math.abs(radius(-halfStep) - 45) <= 1e-8);
  });
});
