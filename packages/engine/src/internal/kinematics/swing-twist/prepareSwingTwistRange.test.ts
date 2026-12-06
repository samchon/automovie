import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { DEFAULT_HUMANOID_ROM } from "../../humanoid-rom/DEFAULT_HUMANOID_ROM";
import { humanoidSwingTwistRange } from "./humanoidSwingTwistRange";
import { prepareSwingTwistRange } from "./prepareSwingTwistRange";
import { swingTwistRangeOf } from "./swingTwistRangeOf";

describe("prepareSwingTwistRange", () => {
  const constraint: IAutoMovieJointConstraint = DEFAULT_HUMANOID_ROM.leftUpperArm!;
  const frame = swingTwistRangeOf("leftUpperArm")!;
  const canonical = humanoidSwingTwistRange("leftUpperArm", constraint)!;

  test("returns the canonical humanoid range for its own frame and constraint", () => {
    assert.equal(prepareSwingTwistRange("leftUpperArm", frame, constraint), canonical);
  });

  test("prepares a separate region for a tighter reach on the same basis", () => {
    const narrowed: IAutoMovieJointConstraint = { ...constraint, swingTwist: { ...constraint.swingTwist!, reach: 60 } };
    const rig = prepareSwingTwistRange("leftUpperArm", frame, narrowed);
    assert.equal(rig.swing, canonical.swing);
    assert.equal(rig.region.constraint, narrowed);
    assert.ok(Math.max(...rig.region.table) <= 60);
    assert.ok(canonical.region.greatest > 60);
  });
});
