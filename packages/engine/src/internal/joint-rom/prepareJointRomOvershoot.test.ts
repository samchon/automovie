import type { IAutoMovieJointConstraint, IAutoMovieJointPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSwingTwistRange } from "../kinematics/swing-twist/prepareSwingTwistRange";
import { prepareJointRomOvershoot } from "./prepareJointRomOvershoot";

function angles(values: Partial<Omit<IAutoMovieJointPose, "bone">>): IAutoMovieJointPose {
  return { bone: "leftUpperArm", flexion: null, abduction: null, twist: null, ...values };
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-8, `expected ${expected}, received ${actual}`);
}

describe("prepareJointRomOvershoot", (): void => {
  test("reads no overshoot on an unconstrained joint", (): void => {
    const over = prepareJointRomOvershoot("neck", null);
    assert.equal(over({ bone: "neck", flexion: 1e6, abduction: -1e6, twist: 1e6 }), 0);
  });

  test("reads the degrees outside a hinge's flexion range", (): void => {
    const over = prepareJointRomOvershoot("leftLowerLeg", {
      flexion: { min: -150, max: 0 },
      abduction: { min: 0, max: 0 },
      twist: { min: 0, max: 0 },
    });
    assert.ok(Math.abs(over({ bone: "leftLowerLeg", flexion: -100, abduction: 0, twist: 0 })) <= 1e-9);
    assert.ok(Math.abs(over({ bone: "leftLowerLeg", flexion: 12, abduction: 0, twist: 0 }) - 12) <= 1e-6);
  });

  test("sums box and immobile-axis distances and admits their boundaries", (): void => {
    const score = prepareJointRomOvershoot("leftUpperArm", { flexion: { min: 10, max: 30 }, abduction: null, twist: { min: -5, max: 5 } });
    assert.equal(score(angles({})), 0);
    assert.equal(score(angles({ flexion: 10, twist: -5 })), 0);
    assert.equal(score(angles({ flexion: 30, twist: 5 })), 0);
    // 12 below flexion, 7 off the immobile abduction, 3 past twist.
    assert.equal(score(angles({ flexion: -2, abduction: -7, twist: 8 })), 22);
    assert.equal(score(angles({ flexion: 32, abduction: 7, twist: -8 })), 12);
  });

  test("adds the swing cone's overshoot to the box's", (): void => {
    const score = prepareJointRomOvershoot("leftUpperArm", {
      flexion: { min: -45, max: 45 },
      abduction: { min: -90, max: 90 },
      twist: null,
      swingDeg: 40,
    });
    // 15 past the flexion box and 20 past the 40 degree cone.
    near(score(angles({ flexion: 60 })), 35);
    near(score(angles({ abduction: 60 })), 20);
    near(score(angles({ flexion: 20 })), 0);
  });

  test("scores physical swing and twist when given a prepared swing-twist frame", (): void => {
    const range: IAutoMovieJointConstraint = {
      flexion: { min: -90, max: 90 },
      abduction: { min: -90, max: 90 },
      twist: { min: -180, max: 180 },
      swingTwist: { twist: { min: -15, max: 15 }, reach: 45 },
    };
    const rig = prepareSwingTwistRange(
      "leftUpperArm",
      {
        axes: { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 1, z: 0 }, twist: { x: 0, y: 0, z: 1 } },
        frame: { twist: { sign: -1, neutral: 10 } },
      },
      range,
    );
    const score = prepareJointRomOvershoot("leftUpperArm", range, rig);
    for (const [flexion, twist, expected] of [
      [20, 10, 0],
      [60, 10, 15],
      [0, 40, 25],
      [60, 40, 40],
    ] as const)
      near(score(angles({ flexion, abduction: 0, twist })), expected);
  });

  test("reads no angle of an unconstrained joint", (): void => {
    const input: IAutoMovieJointPose = angles({});
    for (const key of ["flexion", "abduction", "twist"] as const)
      Object.defineProperty(input, key, {
        get: (): never => {
          throw new Error("unneeded channel read");
        },
      });
    assert.equal(prepareJointRomOvershoot("leftUpperArm", null)(input), 0);
  });
});
