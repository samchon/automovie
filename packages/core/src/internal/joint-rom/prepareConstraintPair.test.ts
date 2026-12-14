import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointConstraint, IAutoMovieJointPose } from "@automovie/interface";

import { prepareConstraintPair } from "./prepareConstraintPair";

const BOX: IAutoMovieJointConstraint = { flexion: { min: 0, max: 120 }, abduction: null, twist: { min: -30, max: 30 } };

describe("prepareConstraintPair", () => {
  test("passes joints and values through without a constraint", () => {
    const pair = prepareConstraintPair("leftLowerArm", null, () => undefined);
    const joint: IAutoMovieJointPose = { bone: "leftLowerArm", flexion: 500, abduction: 9, twist: null };
    assert.equal(pair.joint(joint), joint);
    assert.deepEqual(pair.values("rightLowerArm", 1, 2, 3), { bone: "rightLowerArm", flexion: 1, abduction: 2, twist: 3 });
  });

  test("clamps a joint and loose values to the constraint under its own bone", () => {
    const pair = prepareConstraintPair("leftLowerArm", BOX, () => undefined);
    const joint: IAutoMovieJointPose = { bone: "leftLowerArm", flexion: 150, abduction: 5, twist: -40 };
    assert.deepEqual(pair.joint(joint), { bone: "leftLowerArm", flexion: 120, abduction: 0, twist: -30 });
    assert.deepEqual(pair.values("rightLowerArm", 150, null, 0), { bone: "leftLowerArm", flexion: 120, abduction: null, twist: 0 });
  });

  test("reads the rig frame only for a swing-twist limit", () => {
    let reads = 0;
    prepareConstraintPair("leftLowerArm", BOX, () => {
      ++reads;
      return undefined;
    });
    assert.equal(reads, 0);
    prepareConstraintPair(
      "leftUpperArm",
      {
        flexion: { min: 0, max: 120 },
        abduction: { min: -20, max: 40 },
        twist: { min: -30, max: 30 },
        swingTwist: { twist: { min: -30, max: 30 } },
      },
      () => {
        ++reads;
        return undefined;
      },
    );
    assert.equal(reads, 1);
  });
});
