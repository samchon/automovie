import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_kinematics_prepared_joint_basis(): void {
  const basis: IAutoMovieJointAxes = AutoMovieEngineHumanoidJointAxes.leftUpperArm!;
  const frame = AutoMovieEngineHumanoidRestFrame.leftUpperArm;
  const joints = [
    { flexion: 30, abduction: 20, twist: 10 },
    { flexion: -45, abduction: 60, twist: -15 },
    { flexion: 0, abduction: 0, twist: 0 },
  ];

  const compose = AutoMovieEngineKinematics.prepareJointToQuaternion(
    basis,
    frame,
  );
  const decompose = AutoMovieEngineKinematics.prepareDecomposeJointRotation(
    basis,
    frame,
  );
  joints.forEach((joint, i): void => {
    const rotation: IAutoMovieQuaternion = compose(joint);
    const angles = decompose(rotation);
    assert.ok(
      Math.abs(angles.flexion - joint.flexion) <= 1e-9 &&
    Math.abs(angles.abduction - joint.abduction) <= 1e-9 &&
    Math.abs(angles.twist - joint.twist) <= 1e-9,
      `round trip ${i}`,
    );
  });
}
