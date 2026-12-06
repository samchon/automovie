import type { IAutoMovieJointPose, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";
import type { IComposed } from "./IComposed";
import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import { prepareLine } from "./prepareLine";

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

function record(clamp: IJointClamp): IJointProjectionClamp {
  return { props: { clamp }, initial: clamp, nativeInitial: true, admit: (used: IJointClamp, joint: IAutoMovieJointPose) => used(joint), reference: HELD };
}

function twistWithin(min: number, max: number): IJointClamp {
  return (joint: IAutoMovieJointPose): IAutoMovieJointPose => ({ ...joint, twist: Math.max(min, Math.min(max, joint.twist ?? 0)) });
}

describe("prepareLine", () => {
  test("solves the closed-form peak within the clamp's span", () => {
    const best = prepareLine(TWIST, compose)({ local: LOCAL, clamp: record(twistWithin(-90, 90)), composed })(HELD)!;
    assert.ok(Math.abs(best.joint.twist! - 60) <= 1e-9);
    assert.equal(prepareLine(TWIST, compose)({ local: LOCAL, clamp: record(twistWithin(-90, 40)), composed })(HELD)!.joint.twist, 40);
  });

  test("searches the span when the clamp also moves another axis", () => {
    const coupled: IJointClamp = (joint: IAutoMovieJointPose): IAutoMovieJointPose => ({ ...twistWithin(-90, 90)(joint), flexion: 10 });
    const best = prepareLine(TWIST, compose)({ local: LOCAL, clamp: record(coupled), composed })(HELD)!;
    assert.equal(best.joint.flexion, 10);
    assert.ok(Math.abs(best.joint.twist! - 60) <= 1e-5);
  });

  test("has no line for an axis the clamp pins", () => {
    assert.equal(prepareLine(TWIST, compose)({ local: LOCAL, clamp: record(twistWithin(20, 20)), composed })(HELD), null);
  });
});
