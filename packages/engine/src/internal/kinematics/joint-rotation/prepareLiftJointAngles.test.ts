import type { IAutoMovieJointAxes, IAutoMovieJointConstraint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareLiftJointAngles } from "./prepareLiftJointAngles";

const BASIS: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
  rotationOrder: "flexion-abduction-twist",
};
const NARROW: IAutoMovieJointConstraint = {
  flexion: { min: -10, max: 10 },
  abduction: { min: -10, max: 10 },
  twist: { min: -30, max: 30 },
};

describe("prepareLiftJointAngles", () => {
  test("lifts through the frame without scoring when there is no domain or constraint", () => {
    const frame = { flexion: { sign: -1 as const, neutral: 10 } };
    for (const domain of [undefined, { bone: "leftUpperArm" as const, constraint: null }])
      assert.deepEqual(prepareLiftJointAngles(BASIS, 1, frame, domain)({ flexion: -90, abduction: 5, twist: 7 }), {
        angles: { flexion: 100, abduction: 5, twist: 7 },
        overshoot: undefined,
      });
  });

  test("keeps a principal reading inside the box", () => {
    const lift = prepareLiftJointAngles(BASIS, 1, undefined, { bone: "leftUpperArm", constraint: NARROW });
    assert.deepEqual(lift({ flexion: 4, abduction: -3, twist: 20 }), { angles: { flexion: 4, abduction: -3, twist: 20 }, overshoot: 0 });
  });

  test("takes the principal's full-turn alias inside the box", () => {
    const lift = prepareLiftJointAngles(BASIS, 1, undefined, { bone: "leftUpperArm", constraint: NARROW });
    assert.deepEqual(lift({ flexion: 0, abduction: 0, twist: 350 }), { angles: { flexion: 0, abduction: 0, twist: -10 }, overshoot: 0 });
  });

  test("takes the alternate Euler reading when only it fits the box", () => {
    // (f, a, t) and (f + 180, 180 - a, t + 180) are one rotation in this
    // order; the principal (-150, 60, -140) reads as (30, 120, 40).
    const lift = prepareLiftJointAngles(BASIS, 1, undefined, {
      bone: "leftUpperArm",
      constraint: { flexion: { min: 0, max: 90 }, abduction: { min: 100, max: 170 }, twist: { min: 0, max: 90 } },
    });
    assert.deepEqual(lift({ flexion: -150, abduction: 60, twist: -140 }), { angles: { flexion: 30, abduction: 120, twist: 40 }, overshoot: 0 });
  });

  test("does not report the box score of a swing-twist constraint", () => {
    const lift = prepareLiftJointAngles(BASIS, 1, undefined, {
      bone: "leftUpperArm",
      constraint: { ...NARROW, swingTwist: { twist: { min: -30, max: 30 } } },
    });
    assert.equal(lift({ flexion: 4, abduction: -3, twist: 20 }).overshoot, undefined);
    assert.equal(lift({ flexion: 40, abduction: -3, twist: 20 }).overshoot, undefined);
  });
});
