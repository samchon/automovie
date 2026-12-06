import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { HumanHandShape } from "../../../hand-kinematics/presets/HumanHandShape";
import { STACKED } from "./STACKED";
import { pose } from "./pose";

describe("pose", () => {
  const shape = { hip: 80, knee: 90, shoulder: 20, elbow: 30 };
  const hands = {
    ...HumanHandShape("left", "relaxed"),
    ...HumanHandShape("right", "relaxed"),
  };

  test("keys a supine or prone pose with both legs and arms slightly apart", () => {
    assert.deepEqual(pose(10, -5, { ...shape, neck: 15, ankle: -10 }), {
      pitch: 10,
      roll: -5,
      joints: {
        ...hands,
        leftUpperLeg: [80, 5, 0],
        leftLowerLeg: [90, 0, 0],
        leftFoot: [-10, 0, 0],
        leftUpperArm: [20, 10, 0],
        leftLowerArm: [30, 0, 0],
        rightUpperLeg: [80, 5, 0],
        rightLowerLeg: [90, 0, 0],
        rightFoot: [-10, 0, 0],
        rightUpperArm: [20, 10, 0],
        rightLowerArm: [30, 0, 0],
        neck: [15, 0, 0],
      },
    });
  });

  test("stacks the upper leg on the lower one in a side-lying pose", () => {
    const left = pose(0, 90, shape, "left").joints;
    assert.deepEqual(left.leftUpperLeg, [80, 0, 0]);
    assert.deepEqual(left.rightUpperLeg, [80, -STACKED, 0]);
    assert.deepEqual(left.leftUpperArm, [20, 0, 0]);
    assert.deepEqual(left.rightUpperArm, [20, 0, 0]);
    const right = pose(0, -90, shape, "right").joints;
    assert.deepEqual(right.rightUpperLeg, [80, 0, 0]);
    assert.deepEqual(right.leftUpperLeg, [80, -STACKED, 0]);
  });

  test("reads an unkeyed neck and ankle as neutral", () => {
    const joints = pose(0, 0, shape).joints;
    assert.deepEqual(joints.neck, [0, 0, 0]);
    assert.deepEqual(joints.leftFoot, [0, 0, 0]);
    assert.deepEqual(joints.rightFoot, [0, 0, 0]);
  });
});
