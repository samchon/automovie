import type { IAutoMovieJointPose, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import { prepareSolveJointByCoordinateSweep } from "./prepareSolveJointByCoordinateSweep";

const REFERENCE: IAutoMovieJointPose = { bone: "leftLowerArm", flexion: null, abduction: null, twist: 0 };

// The twist turns the joint about +z.
function compose(joint: Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">): IAutoMovieQuaternion {
  const half: number = ((joint.twist ?? 0) * Math.PI) / 360;
  return { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) };
}

// A clamp that pins flexion and abduction at rest and bounds the twist.
function twistWithin(min: number, max: number): IJointClamp {
  return (joint: IAutoMovieJointPose): IAutoMovieJointPose => ({ ...joint, flexion: null, abduction: null, twist: Math.max(min, Math.min(max, joint.twist ?? 0)) });
}

function record(clamp: IJointClamp): IJointProjectionClamp {
  return { props: { clamp }, initial: clamp, nativeInitial: true, admit: (used: IJointClamp, joint: IAutoMovieJointPose) => used(joint), reference: REFERENCE };
}

const LOCAL: IAutoMovieQuaternion = compose({ flexion: null, abduction: null, twist: 60 });
const RAW: IAutoMovieJointPose = { ...REFERENCE, twist: 60 };

describe("prepareSolveJointByCoordinateSweep", () => {
  const solve = prepareSolveJointByCoordinateSweep({ frame: undefined, compose });

  test("keeps the clamp's reference when it shows the raw reading", () => {
    const clamp: IJointProjectionClamp = record(twistWithin(-90, 90));
    assert.equal(solve({ local: LOCAL, raw: REFERENCE, clamp, requested: false }), REFERENCE);
    assert.deepEqual(solve({ local: LOCAL, raw: REFERENCE, clamp, requested: true }), { joint: REFERENCE, quaternion: compose(REFERENCE) });
  });

  test("sweeps the free coordinate to the target within the clamp", () => {
    const free = solve({ local: LOCAL, raw: RAW, clamp: record(twistWithin(-90, 90)), requested: false }) as IAutoMovieJointPose;
    assert.ok(Math.abs(free.twist! - 60) <= 1e-9, `twist ${free.twist}`);
    const bounded = solve({ local: LOCAL, raw: RAW, clamp: record(twistWithin(-90, 40)), requested: false }) as IAutoMovieJointPose;
    assert.equal(bounded.twist, 40);
  });

  test("returns the swept joint's composed rotation when requested", () => {
    const projection = solve({ local: LOCAL, raw: RAW, clamp: record(twistWithin(-90, 40)), requested: true });
    assert.ok("quaternion" in projection);
    assert.equal(projection.joint.twist, 40);
    assert.deepEqual(projection.quaternion, compose(projection.joint));
  });

  test("leaves the reference when no coordinate can move", () => {
    assert.equal(solve({ local: LOCAL, raw: RAW, clamp: record(twistWithin(0, 0)), requested: false }), REFERENCE);
  });
});
