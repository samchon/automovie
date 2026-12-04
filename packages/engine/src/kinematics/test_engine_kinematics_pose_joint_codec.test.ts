import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMoviePoseRig,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_kinematics_pose_joint_codec(): void {
  // 1.
  const plain = AutoMovieEngineKinematics.preparePoseJointCodec();
  const back: number[] = plain.angles(
    AutoMovieEngineBoneIndex.leftUpperArm,
    plain.rotation(AutoMovieEngineBoneIndex.leftUpperArm, [30, 20, 10]),
  );
  assert.ok(
    [30, 20, 10].every((x: number, i: number): boolean => Math.abs(back[i]! - x) <= 1e-9),
    "round trip",
  );
  assert.deepEqual(plain.ball(AutoMovieEngineBoneIndex.leftLowerLeg), true, "ball");

  // 2.
  function box(twist: number): IAutoMovieJointConstraint {
    return {
      flexion: { min: -40, max: 40 },
      abduction: { min: -30, max: 30 },
      twist: { min: -twist, max: twist },
    };
  }
  function bone(
    name: "hips" | "spine",
    constraint: IAutoMovieJointConstraint,
  ): IAutoMovieBone {
    return {
      bone: name,
      parent: name === "hips" ? null : "hips",
      rest: {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint,
    };
  }
  const rig: IAutoMoviePoseRig = {
    skeleton: {
      id: "rig",
      bones: [bone("hips", box(20)), bone("spine", box(0))],
    },
  };
  const codec = AutoMovieEngineKinematics.preparePoseJointCodec(rig);
  assert.deepEqual(
    [
    codec.ball(AutoMovieEngineBoneIndex.hips),
    codec.ball(AutoMovieEngineBoneIndex.spine),
],
    [true, false],
    "free and fixed",
  );

  // 3.
  const indexed = AutoMovieEngineKinematics.indexPoseJoints({
    skeleton: "rig",
    root: null,
    joints: [
      { bone: "hips", flexion: 1, abduction: 2, twist: 3 },
      { bone: "spine", flexion: null, abduction: 5, twist: null },
      { bone: "hips", flexion: 7, abduction: 8, twist: 9 },
    ],
  });
  assert.deepEqual(
    [
    indexed[AutoMovieEngineBoneIndex.hips],
    indexed[AutoMovieEngineBoneIndex.spine],
],
    [
    [7, 8, 9],
    [0, 5, 0],
],
    "index",
  );
}
