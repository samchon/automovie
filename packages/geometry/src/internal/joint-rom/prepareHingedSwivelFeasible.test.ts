import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointConstraint, IAutoMovieQuaternion } from "@automovie/interface";

import { prepareHingedSwivelFeasible } from "./prepareHingedSwivelFeasible";

const DEFAULT_JOINT_AXES = AutoMovieGeometryKinematicsOperations.DEFAULT_JOINT_AXES;

const BOX: IAutoMovieJointConstraint = {
  flexion: { min: -10, max: 10 },
  abduction: { min: -10, max: 10 },
  twist: { min: -30, max: 30 },
};

// A swivel turns the joint about the default twist axis, +y.
function yaw(angle: number): IAutoMovieQuaternion {
  return { x: 0, y: Math.sin((angle * Math.PI) / 360), z: 0, w: Math.cos((angle * Math.PI) / 360) };
}

describe("prepareHingedSwivelFeasible", () => {
  test("returns the wrapped interval where the twist stays within 30 degrees", () => {
    // A joint may stand a thousandth of a radian past its range.
    const allowed: number = 0.18 / Math.PI;
    const admissible = prepareHingedSwivelFeasible({ basis: DEFAULT_JOINT_AXES, constraint: BOX })(yaw);
    assert.ok(admissible !== "all" && admissible.length === 1);
    assert.ok(Math.abs(admissible[0]!.from - (330 - allowed)) <= 0.04);
    assert.ok(Math.abs(admissible[0]!.to - (390 + allowed)) <= 0.04);
  });

  test("admits the whole turn on an unconstrained joint", () => {
    assert.equal(prepareHingedSwivelFeasible({ basis: DEFAULT_JOINT_AXES, constraint: null })(yaw), "all");
  });
});
