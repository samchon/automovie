import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCoreQuaternion } from "../math/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../math/AutoMovieCoreVector3";
import { AutoMovieCoreHumanoidJointAxes } from "./AutoMovieCoreHumanoidJointAxes";
import { AutoMovieCoreHumanoidRestFrame } from "../rom/AutoMovieCoreHumanoidRestFrame";
import { AutoMovieCoreKinematics } from "./AutoMovieCoreKinematics";

describe("canonical hip joint axes", () => {
  /**
   * @evidence contracts/development/testing.md#behavioral-verification Tests each public hip chart and its clinical rotation round trip at a seated key.
   * @evidence contracts/development/testing.md#independent-expectations The femur's axis must stay put under internal or external rotation, so its rest-axis vector gives a test independent of the angle reader.
   */
  test.each(["leftUpperLeg", "rightUpperLeg"] as const)("%s twists along the flexed femur", (bone) => {
    const axes = AutoMovieCoreHumanoidJointAxes[bone]!;
    const frame = AutoMovieCoreHumanoidRestFrame[bone];
    const rotate = AutoMovieCoreKinematics.prepareJointToQuaternion(axes, frame);
    const seated = { bone, flexion: 83.3, abduction: 20, twist: 55.2 };
    const crossed = rotate(seated);
    const untilted = rotate({ ...seated, twist: 0 });
    const femur = { x: 0, y: -1, z: 0 };
    assert.ok(AutoMovieCoreVector3.distance(
      AutoMovieCoreQuaternion.rotateVector(crossed, femur),
      AutoMovieCoreQuaternion.rotateVector(untilted, femur),
    ) <= 1e-12);
    const result = AutoMovieCoreKinematics.prepareDecomposeJointRotation(axes, frame)(crossed);
    for (const angle of ["flexion", "abduction", "twist"] as const)
      assert.ok(Math.abs(result[angle] - seated[angle]) <= 1e-9, angle);
  });
});
