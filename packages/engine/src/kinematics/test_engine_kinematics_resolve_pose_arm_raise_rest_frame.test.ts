import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineSkeletonPose,
} from "@automovie/engine";
import {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { namedFacts } from "../../../../test/src/features/internal/namedFacts";
import { nclose } from "../../../../test/src/features/internal/nclose";

export function test_engine_kinematics_resolve_pose_arm_raise_rest_frame(): void {
  // A minimal T-pose-arm rig matching the stickman's arm geometry: identity rest
  // rotations, the shoulder raised off the chest, each arm reaching out along ±x.
  function bone(
    b: AutoMovieHumanoidBone,
    parent: AutoMovieHumanoidBone | null,
    t: [number, number, number],
  ): IAutoMovieBone {
    return {
      bone: b,
      parent,
      rest: {
        translation: { x: t[0], y: t[1], z: t[2] },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: null,
    };
  }
  const skeleton: IAutoMovieSkeleton = {
    id: "tpose-arms",
    bones: [
      bone("hips", null, [0, 0.92, 0]),
      bone("spine", "hips", [0, 0.2, 0]),
      bone("chest", "spine", [0, 0.22, 0]),
      bone("leftUpperArm", "chest", [0.17, 0.14, 0]),
      bone("leftLowerArm", "leftUpperArm", [0.29, 0, 0]),
      bone("leftHand", "leftLowerArm", [0.26, 0, 0]),
      bone("rightUpperArm", "chest", [-0.17, 0.14, 0]),
      bone("rightLowerArm", "rightUpperArm", [-0.29, 0, 0]),
      bone("rightHand", "rightLowerArm", [-0.26, 0, 0]),
    ],
  };

  function pose(joints: IAutoMoviePose["joints"]): IAutoMoviePose {
    return {
      skeleton: skeleton.id,
      root: null,
      joints,
    };
  }
  function arm(
    bone: "leftUpperArm" | "rightUpperArm",
    abduction: number,
  ): IAutoMoviePose["joints"][number] {
    return {
      bone,
      flexion: null,
      abduction,
      twist: null,
    };
  }
  const raw = AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
    skeleton,
    AutoMovieEngineHumanoidJointAxes,
  );
  const rawArms = raw.prepareBones([
    "leftUpperArm",
    "rightUpperArm",
    "leftHand",
    "rightHand",
  ]);
  const clinicalHands =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
      skeleton,
      AutoMovieEngineHumanoidJointAxes,
      AutoMovieEngineHumanoidRestFrame,
    ).prepareBones(["leftHand", "rightHand"]);
  const leftHand: number = AutoMovieEngineBoneIndex.leftHand;
  const rightHand: number = AutoMovieEngineBoneIndex.rightHand;
  const rest: IAutoMovieResolvedBones = rawArms.map(pose([]));
  const shoulderL: number =
    rest[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition.y;
  const shoulderR: number =
    rest[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition.y;

  // 1. at rest the hands hang level with the shoulders (a horizontal T-pose arm)
  assert.deepEqual(
    namedFacts([
    [
        "ncloseYOfPose",
        (): boolean => nclose(rest[leftHand]!.worldPosition.y, shoulderL, 1e-9),
    ],
    [
        "ncloseYOfPose2",
        (): boolean => nclose(rest[rightHand]!.worldPosition.y, shoulderR, 1e-9),
    ],
]),
    { ncloseYOfPose: true, ncloseYOfPose2: true },
    "at rest each hand sits at shoulder height",
  );

  // 2. clinical abduction 180 raises BOTH arms overhead with the same value; 0
  //    drops both: the no-mirror semantic the flip delivers.
  const up: IAutoMoviePose = pose([
    arm("leftUpperArm", 180),
    arm("rightUpperArm", 180),
  ]);
  const [leftUp, rightUp] = clinicalHands.resolve(up);
  assert.deepEqual(
    namedFacts([
    [
        "yOfUpLeftHand",
        (): boolean => leftUp!.worldPosition.y > shoulderL + 0.3,
    ],
    [
        "yOfUpRightHand",
        (): boolean => rightUp!.worldPosition.y > shoulderR + 0.3,
    ],
]),
    { yOfUpLeftHand: true, yOfUpRightHand: true },
    "clinical abduction 180 lifts both hands overhead (same value, no mirror)",
  );
  const down: IAutoMoviePose = pose([
    arm("leftUpperArm", 0),
    arm("rightUpperArm", 0),
  ]);
  const [leftDown, rightDown] = clinicalHands.resolve(down);
  assert.deepEqual(
    namedFacts([
    [
        "yOfDownLeftHand",
        (): boolean => leftDown!.worldPosition.y < shoulderL - 0.3,
    ],
    [
        "yOfDownRightHand",
        (): boolean => rightDown!.worldPosition.y < shoulderR - 0.3,
    ],
]),
    { yOfDownLeftHand: true, yOfDownRightHand: true },
    "clinical abduction 0 lets both hands hang below the shoulders",
  );

  // 3. the clinical read equals the pre-converted rig pose (left 180 ≡ rig 90,
  //    right 180 ≡ rig −90): the rest frame is exactly that per-side remap.
  assert.ok(
    nclose(clinicalHands.map(pose([arm("leftUpperArm", 180)]))[leftHand]!
    .worldPosition.y, rawArms.map(pose([arm("leftUpperArm", 90)]))[leftHand]!.worldPosition.y, 1e-9),
    "left clinical 180 resolves to the same height as raw rig 90",
  );
  assert.ok(
    nclose(clinicalHands.map(pose([arm("rightUpperArm", 180)]))[rightHand]!
    .worldPosition.y, rawArms.map(pose([arm("rightUpperArm", -90)]))[rightHand]!.worldPosition
    .y, 1e-9),
    "right clinical 180 resolves to the same height as raw rig −90",
  );
}
