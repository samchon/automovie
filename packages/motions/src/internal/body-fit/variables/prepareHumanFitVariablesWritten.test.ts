import type {
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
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
});
