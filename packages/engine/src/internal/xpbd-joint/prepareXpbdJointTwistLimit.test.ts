import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareXpbdJointTwistLimit } from "./prepareXpbdJointTwistLimit";

describe("prepareXpbdJointTwistLimit", () => {
  const cone: IAutoMoviePhysicalJoint.ISwingTwist = {
    twistAxis: { x: 0, y: 1, z: 0 },
    swingAxis: { x: 1, y: 0, z: 0 },
    twist: { minimum: -0.5, maximum: 0.5 },
    swingU: { minimum: -1, maximum: 1 },
    swingV: { minimum: -1, maximum: 1 },
  } as IAutoMoviePhysicalJoint.ISwingTwist;

  test("prepares no limit for a joint without a swing-twist cone", () => {
    assert.equal(prepareXpbdJointTwistLimit(undefined), undefined);
  });

  test("returns a relative rotation inside the cone as given", () => {
    const limit = prepareXpbdJointTwistLimit(cone)!;
    const inside = { x: 0, y: Math.sin(0.1), z: 0, w: Math.cos(0.1) };
    assert.equal(limit(inside), inside);
  });

  test("clamps a twist past its range", () => {
    const limit = prepareXpbdJointTwistLimit(cone)!;
    const limited = limit({ x: 0, y: Math.sin(0.4), z: 0, w: Math.cos(0.4) });
    assert.ok(Math.abs(limited.y - Math.sin(0.25)) < 1e-12, JSON.stringify(limited));
    assert.ok(Math.abs(limited.w - Math.cos(0.25)) < 1e-12);
  });
});
