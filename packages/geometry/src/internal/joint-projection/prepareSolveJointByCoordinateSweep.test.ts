import { prepareClampJointRomValues } from "../joint-rom/prepareClampJointRomValues";
import { declareOwnedClamp } from "../joint-rom/declareOwnedClamp";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import { prepareSolveJointByCoordinateSweep } from "./prepareSolveJointByCoordinateSweep";

const prepareAdmitPreparedJointInto = AutoMovieGeometryKinematicsOperations.prepareAdmitPreparedJointInto;
const DEFAULT_JOINT_AXES = AutoMovieGeometryKinematicsOperations.DEFAULT_JOINT_AXES;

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

  test("composeInto flat-buffer path and native skip state match baseline composer bit-for-bit without leakage", () => {
    const constraint: IAutoMovieJointConstraint = {
      flexion: { min: -60, max: 120 },
      abduction: { min: -45, max: 90 },
      twist: { min: -70, max: 70 },
      swingDeg: 75,
    };
    const clampValues = prepareClampJointRomValues("leftUpperArm", constraint);
    const nativeClamp: IJointClamp = declareOwnedClamp(
      (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
        clampValues(joint.flexion, joint.abduction, joint.twist, joint),
      constraint,
    );
    const composeInto = prepareAdmitPreparedJointInto({
      axes: DEFAULT_JOINT_AXES,
      basis: DEFAULT_JOINT_AXES,
      frame: undefined,
    });
    const scratch: Float64Array = new Float64Array(4);
    const refCompose = (joint: Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">): IAutoMovieQuaternion => {
      composeInto(scratch, 0, joint.flexion, joint.abduction, joint.twist);
      return { x: scratch[0]!, y: scratch[1]!, z: scratch[2]!, w: scratch[3]! };
    };
    const baseline = prepareSolveJointByCoordinateSweep({ frame: undefined, compose: refCompose });
    const fast = prepareSolveJointByCoordinateSweep({ frame: undefined, compose: refCompose, composeInto });
    for (const raw of [
      { bone: "leftUpperArm" as const, flexion: 110, abduction: 80, twist: 40 },
      { bone: "leftUpperArm" as const, flexion: -50, abduction: -40, twist: -65 },
      { bone: "leftUpperArm" as const, flexion: 110, abduction: 80, twist: 40 },
    ]) {
      const local: IAutoMovieQuaternion = refCompose(raw);
      const ref: IAutoMovieJointPose = nativeClamp(raw);
      const clampRec: IJointProjectionClamp = {
        props: { clamp: nativeClamp },
        initial: nativeClamp,
        nativeInitial: true,
        admit: (c, j) => c(j),
        reference: ref,
      };
      const a = baseline({ local, raw, clamp: clampRec, requested: true });
      const b = fast({ local, raw, clamp: clampRec, requested: true });
      assert.ok("quaternion" in a && "quaternion" in b);
      assert.ok(Object.is(b.joint.flexion, a.joint.flexion));
      assert.ok(Object.is(b.joint.abduction, a.joint.abduction));
      assert.ok(Object.is(b.joint.twist, a.joint.twist));
      assert.ok(Object.is(b.quaternion.x, a.quaternion.x));
      assert.ok(Object.is(b.quaternion.y, a.quaternion.y));
      assert.ok(Object.is(b.quaternion.z, a.quaternion.z));
      assert.ok(Object.is(b.quaternion.w, a.quaternion.w));
      // Caller mutation of returned objects cannot leak into subsequent queries.
      b.joint.flexion = 999;
      b.quaternion.w = -999;
    }
  });
});
