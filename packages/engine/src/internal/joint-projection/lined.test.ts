import type { IAutoMovieJointPose, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";
import type { IComposed } from "./IComposed";
import { lined } from "./lined";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const HELD: IAutoMovieJointPose = { bone: "leftLowerArm", flexion: null, abduction: null, twist: 0 };
const TWIST: IClinicalAxis = {
  read: (joint: IAutoMovieJointPose): number | null => joint.twist,
  moved: (joint: IAutoMovieJointPose, value: number): IAutoMovieJointPose => ({ ...joint, twist: value }),
  direction: () => ({ x: 0, y: 0, z: 1 }),
  clinical: (angle: number): number => angle,
  rig: (clinical: number | null): number | null => clinical,
  zero: 0,
  half: 180,
};

// The twist turns the joint about +z.
function compose(joint: Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">): IAutoMovieQuaternion {
  const half: number = ((joint.twist ?? 0) * Math.PI) / 360;
  return { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) };
}

// The local target: 60 degrees of twist.
const LOCAL: IAutoMovieQuaternion = compose({ flexion: null, abduction: null, twist: 60 });

function composed(joint: IAutoMovieJointPose): IComposed {
  return { joint, quaternion: compose(joint), error: Math.abs((joint.twist ?? 0) - 60) };
}

const admitAsked = (value: number): IAutoMovieJointPose => TWIST.moved(HELD, value);

describe("lined", () => {
  test("solves the axis's closed-form peak inside the range", () => {
    // The identity and half-turn compositions dot the local target as cos 30 and sin 30: the peak is 60.
    const best = lined(TWIST, compose, LOCAL, HELD, [-90, 90], admitAsked, composed)!;
    assert.ok(Math.abs(best.joint.twist! - 60) <= 1e-9);
  });

  test("takes the nearer end when the peak falls outside the range", () => {
    assert.equal(lined(TWIST, compose, LOCAL, HELD, [-30, 30], admitAsked, composed)!.joint.twist, 30);
  });

  test("checks the peak a turn away from the held reading", () => {
    // Held at 350, the peak 60 is read as 420, then 60 and 780 are tried; only 420 lies in range.
    const best = lined(TWIST, compose, LOCAL, { ...HELD, twist: 350 }, [300, 450], (value: number) => TWIST.moved(HELD, value), (joint) => ({
      joint,
      quaternion: compose(joint),
      error: Math.abs((joint.twist ?? 0) - 420),
    }))!;
    assert.ok(Math.abs(best.joint.twist! - 420) <= 1e-9);
  });

  test("gives up when the clamp moves any clinical axis", () => {
    const moved = (value: number): IAutoMovieJointPose => ({ ...TWIST.moved(HELD, value), flexion: 0 });
    assert.equal(lined(TWIST, compose, LOCAL, HELD, [-90, 90], moved, composed), null);
  });
});
