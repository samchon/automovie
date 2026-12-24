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

/** Which way a point of the part goes, on the left side, as the clinical angle rises. */
const MOTIONS = [
  ["Shoulder", "flexion", "x", 1, "z", 1, "protraction"],
  ["Shoulder", "abduction", "x", 1, "y", 1, "elevation"],
  ["UpperArm", "flexion", "x", 1, "z", 1, "forward raise"],
  ["UpperArm", "twist", "z", 1, "y", 1, "shoulder external rotation"],
  ["LowerArm", "flexion", "x", 1, "z", 1, "elbow flexion"],
  ["LowerArm", "twist", "y", -1, "z", -1, "pronation"],
  ["Hand", "flexion", "x", 1, "y", -1, "palmar flexion"],
  ["Hand", "abduction", "x", 1, "z", 1, "radial deviation"],
  ["IndexProximal", "flexion", "x", 1, "y", -1, "finger flexion"],
  ["IndexProximal", "abduction", "x", 1, "z", 1, "index spread"],
  ["RingProximal", "abduction", "x", 1, "z", -1, "ring spread"],
  ["ThumbProximal", "flexion", "x", 1, "y", -1, "thumb flexion"],
  ["UpperLeg", "flexion", "y", -1, "z", 1, "hip flexion"],
  ["UpperLeg", "abduction", "y", -1, "x", 1, "hip abduction"],
  ["UpperLeg", "twist", "z", 1, "x", 1, "hip external rotation"],
  ["LowerLeg", "flexion", "y", -1, "z", -1, "knee flexion"],
  ["Foot", "flexion", "z", 1, "y", 1, "ankle dorsiflexion"],
  ["Foot", "abduction", "y", -1, "x", 1, "eversion"],
  ["Foot", "twist", "z", 1, "x", 1, "toe-out"],
  ["Toes", "flexion", "z", 1, "y", 1, "toe dorsiflexion"],
] as const;

describe("the clinical axes of both sides", (): void => {
  for (const [part, axis, start, from, toward, to, name] of MOTIONS)
    test(`mirrors ${name} for the same clinical angle`, (): void => {
      for (const [bone, side] of [[`left${part}`, 1], [`right${part}`, -1]] as const) {
        const frame = AutoMovieHumanoidRestFrame[bone];
        const rest = { flexion: 0, abduction: frame?.abduction?.neutral ?? 0, twist: 0 };
        const turn = Pose.prepareJointToQuaternion(AutoMovieHumanoidJointAxes[bone], frame)({ ...rest, [axis]: 30 });
        const probe = { x: 0, y: 0, z: 0 };
        const expected = { x: 0, y: 0, z: 0 };
        probe[start] = from * (start === "x" ? side : 1);
        expected[start] = (probe[start] * Math.sqrt(3)) / 2;
        expected[toward] = (to * (toward === "x" ? side : 1)) / 2;
        assert.ok(AutoMovieGeometryVector3.distance(
          AutoMovieGeometryQuaternion.rotateVector(turn, probe), expected,
        ) < 1e-12, bone);
      }
    });
});
