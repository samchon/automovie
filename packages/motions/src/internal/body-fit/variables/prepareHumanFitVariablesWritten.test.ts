import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { prepareHumanFitVariablesVector } from "./prepareHumanFitVariablesVector";
import { prepareHumanFitVariablesWritten } from "./prepareHumanFitVariablesWritten";

describe("prepareHumanFitVariablesWritten", () => {
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0.25, y: 0.9, z: -1.5 },
    yaw: 30,
    pitch: -4,
    roll: 2,
    joints: { leftUpperLeg: [10, -5, 3], spine: [1, 2, 3] },
    limbs: { leftArm: { point: { x: 0, y: 1, z: 0 }, bend: { x: 0, y: 0, z: -1 } } },
    compression: 0.1,
  };
  const variables: readonly IAutoMovieMotionHumanJacobian.IVariable[] = [
    { kind: "place", axis: "y" },
    { kind: "heading", axis: "pitch" },
    { kind: "angle", bone: "leftUpperLeg", axis: 2 },
    { kind: "angle", bone: "leftUpperLeg", axis: 0 },
    { kind: "angle", bone: "rightLowerLeg", axis: 1 },
  ];

  test("writes each variable into its own place and keeps the rest", () => {
    const written: IAutoMovieMotionHumanPosture = prepareHumanFitVariablesWritten(
      variables,
      posture,
    )(Float64Array.from([1.1, 7, -9, 20, 45]));
    assert.deepEqual(written.root, { x: 0.25, y: 1.1, z: -1.5 });
    assert.deepEqual([written.yaw, written.pitch, written.roll], [30, 7, 2]);
    assert.deepEqual(written.joints.leftUpperLeg, [20, -5, -9]);
    assert.deepEqual(written.joints.rightLowerLeg, [0, 45, 0]);
    assert.deepEqual(written.joints.spine, [1, 2, 3]);
    assert.equal(written.compression, 0.1);
  });

  test("drops the limb goals, which the written angles no longer meet", () => {
    const written = prepareHumanFitVariablesWritten(variables, posture)(
      new Float64Array(variables.length),
    );
    assert.deepEqual(written.limbs, {});
  });

  test("inverts the variable vector's read", () => {
    const vector: Float64Array = prepareHumanFitVariablesVector(variables)(posture);
    const written = prepareHumanFitVariablesWritten(variables, posture)(vector);
    assert.deepEqual(Array.from(prepareHumanFitVariablesVector(variables)(written)), Array.from(vector));
    assert.deepEqual(written.joints.leftUpperLeg, posture.joints.leftUpperLeg);
  });

  test("leaves the given posture unchanged", () => {
    prepareHumanFitVariablesWritten(variables, posture)(Float64Array.from([5, 5, 5, 5, 5]));
    assert.deepEqual(posture.root, { x: 0.25, y: 0.9, z: -1.5 });
    assert.deepEqual(posture.joints.leftUpperLeg, [10, -5, 3]);
    assert.equal(posture.joints.rightLowerLeg, undefined);
  });

  test("isolates repeated pre-indexed writes across all place/heading axes, signed zero and NaN without aliasing", () => {
    const fullVars: readonly IAutoMovieMotionHumanJacobian.IVariable[] = [
      { kind: "place", axis: "x" },
      { kind: "place", axis: "y" },
      { kind: "place", axis: "z" },
      { kind: "heading", axis: "yaw" },
      { kind: "heading", axis: "pitch" },
      { kind: "heading", axis: "roll" },
      { kind: "angle", bone: "spine", axis: 2 },
      { kind: "angle", bone: "spine", axis: 0 },
      { kind: "angle", bone: "spine", axis: 1 },
    ];
    const write = prepareHumanFitVariablesWritten(fullVars, posture);

    const first = write(Float64Array.from([-0, 1.2, -3.4, -0, 5, -6, 9, -0, 8]));
    const poisoned = write(Float64Array.from([Number.NaN, 1e9, -Infinity, Number.NaN, 0, 0, Number.NaN, 0, 0]));
    const second = write(Float64Array.from([-0, 1.2, -3.4, -0, 5, -6, 9, -0, 8]));

    assert.ok(Number.isNaN(poisoned.root.x));
    assert.notEqual(first.root, second.root);
    assert.notEqual(first.joints, second.joints);
    assert.notEqual(first.joints.spine, second.joints.spine);

    // Exact IEEE-754 signed-zero preservation and zero state leakage.
    assert.ok(Object.is(first.root.x, -0));
    assert.ok(Object.is(second.root.x, -0));
    assert.ok(Object.is(second.yaw, -0));
    assert.ok(Object.is(second.joints.spine![0], -0));
    assert.deepEqual(second.joints.spine, [-0, 8, 9]);
    assert.deepEqual([second.yaw, second.pitch, second.roll], [-0, 5, -6]);
  });
});
