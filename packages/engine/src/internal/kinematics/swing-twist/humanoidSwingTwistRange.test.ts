import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { DEFAULT_HUMANOID_ROM } from "../../humanoid-rom/DEFAULT_HUMANOID_ROM";
import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import { HUMANOID_SWING_TWIST } from "./HUMANOID_SWING_TWIST";
import { humanoidSwingTwistRange } from "./humanoidSwingTwistRange";

describe("humanoidSwingTwistRange", () => {
  const constraint: IAutoMovieJointConstraint = DEFAULT_HUMANOID_ROM.leftUpperArm!;

  test("returns the shared prepared range for the canonical constraint", () => {
    assert.equal(humanoidSwingTwistRange("leftUpperArm", constraint), HUMANOID_SWING_TWIST[BONE_INDEX.leftUpperArm]);
  });

  test("prepares a separate range for any other constraint", () => {
    const narrowed: IAutoMovieJointConstraint = { ...constraint, swingTwist: { ...constraint.swingTwist!, reach: 60 } };
    const rig = humanoidSwingTwistRange("leftUpperArm", narrowed)!;
    assert.notEqual(rig, HUMANOID_SWING_TWIST[BONE_INDEX.leftUpperArm]);
    assert.equal(rig.region.constraint, narrowed);
  });
});
