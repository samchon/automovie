import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { clampJointToSkeletonOwnsConstraint } from "./clampJointToSkeletonOwnsConstraint";
import type { IClamp } from "./IClamp";
import { prepareConstraintClamp } from "./prepareConstraintClamp";

const CONSTRAINT: IAutoMovieJointConstraint = {
  flexion: { min: -10, max: 40 },
  abduction: { min: -20, max: 20 },
  twist: null,
};

describe("prepareConstraintClamp", (): void => {
  test("skips reading the rig frame for ungated constraints, reads once for swing-twist, and attaches the owned constraint", (): void => {
    let rigReads = 0;
    const clamp: IClamp = prepareConstraintClamp("neck", CONSTRAINT, () => {
      rigReads += 1;
      return undefined;
    });
    assert.equal(rigReads, 0);
    assert.equal(clampJointToSkeletonOwnsConstraint(clamp, CONSTRAINT), true);
    assert.equal(clamp.owned?.constraint, CONSTRAINT);

    assert.deepEqual(clamp({ bone: "neck", flexion: 60, abduction: -30, twist: 10 }), {
      bone: "neck",
      flexion: 40,
      abduction: -20,
      twist: 0,
    });
    clamp({ bone: "neck", flexion: 0, abduction: 0, twist: 0 });
    assert.equal(rigReads, 0);

    const gatedConstraint: IAutoMovieJointConstraint = {
      flexion: { min: 0, max: 120 },
      abduction: { min: -20, max: 40 },
      twist: { min: -30, max: 30 },
      swingTwist: { twist: { min: -30, max: 30 }, reach: 60 },
    };
    let gatedReads = 0;
    const gated: IClamp = prepareConstraintClamp("leftUpperArm", gatedConstraint, () => {
      gatedReads += 1;
      return undefined;
    });
    assert.equal(gatedReads, 1);
    assert.equal(clampJointToSkeletonOwnsConstraint(gated, gatedConstraint), true);
    gated({ bone: "leftUpperArm", flexion: 0, abduction: 40, twist: 0 });
    assert.equal(gatedReads, 1);
  });

  test("skips reading the rig frame and leaves poses untouched when constraint is null", (): void => {
    let rigReads = 0;
    const clamp: IClamp = prepareConstraintClamp("hips", null, () => {
      rigReads += 1;
      return undefined;
    });
    assert.equal(rigReads, 0);
    assert.equal(clamp.owned?.producer, clamp);
    assert.equal(clamp.owned?.constraint, null);
    const pose = { bone: "hips" as const, flexion: 120, abduction: -90, twist: 75 };
    assert.equal(clamp(pose), pose);
  });
});
