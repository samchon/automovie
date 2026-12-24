import {
  AutoMovieGeometryKinematicsOperations as Kinematics,
  AutoMovieGeometryPoseResolutionOperations as Pose,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanoidJointAxes } from "./AutoMovieHumanoidJointAxes";
import { AutoMovieHumanoidRestFrame } from "./AutoMovieHumanoidRestFrame";

describe("canonical hip joint axes", () => {
  test.each(["leftUpperLeg", "rightUpperLeg"] as const)("%s twists along the flexed femur", (bone) => {
    const axes = AutoMovieHumanoidJointAxes[bone]!;
    const frame = AutoMovieHumanoidRestFrame[bone];
    const rotate = Pose.prepareJointToQuaternion(axes, frame);
    const seated = { bone, flexion: 83.3, abduction: 20, twist: 55.2 };
    const crossed = rotate(seated);
    const untilted = rotate({ ...seated, twist: 0 });
    const femur = { x: 0, y: -1, z: 0 };
    assert.ok(AutoMovieGeometryVector3.distance(
      AutoMovieGeometryQuaternion.rotateVector(crossed, femur),
      AutoMovieGeometryQuaternion.rotateVector(untilted, femur),
    ) <= 1e-12);
    const result = Kinematics.prepareDecomposeJointRotation(axes, frame)(crossed);
    for (const angle of ["flexion", "abduction", "twist"] as const)
      assert.ok(Math.abs(result[angle] - seated[angle]) <= 1e-9, angle);
  });
});
