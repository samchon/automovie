import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { AutoMovieCoreHumanoidJointAxes } from "./AutoMovieCoreHumanoidJointAxes";
import { AutoMovieCoreHumanoidRestFrame } from "../../rom/AutoMovieCoreHumanoidRestFrame";
import { AutoMovieCoreKinematics } from "../forward/AutoMovieCoreKinematics";

describe("canonical hip joint axes", () => {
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
