import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSkeletonPose,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAxisFrame,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanFixture } from "../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/** How near a fitted hand's rotation lies to its demand, degrees. */
const TURN: number = 1e-3;

/** How near a mirrored fit's clinical angles lie to the original's, degrees. */
const MIRROR: number = 1e-5;

/** The right arm's bones and their left twins. */
const TWINS: Readonly<
  Partial<Record<AutoMovieHumanoidBone, AutoMovieHumanoidBone>>
> = {
  rightUpperArm: "leftUpperArm",
  rightLowerArm: "leftLowerArm",
  rightHand: "leftHand",
};

/**
 * `prepareFitChainToTarget` fits a two-bone chain to a target point and, given one, an
 * effector rotation: the wrist takes the demand, the forearm's twist supplying
 * only the part of it about the forearm's axis (`solveDistalTwist`), and the
 * fit is left-right symmetric, a mirrored target and demand giving the mirrored
 * clinical angles.
 *
 * The stored average adult rig supplies the skeleton and topology.
 * The target is ahead of the shoulder. The pose authors -20 degrees of
 * wrist flexion and -10 degrees of wrist abduction.
 *
 * The demands turn the fitted hand 12 degrees about the forearm's axis,
 * across it and between.
 *
 * Scenarios:
 *
 * 1. The hand reaches each demand within a thousandth of a degree.
 * 2. The forearm's twist changes by no more than the demand's 12 degrees, and by
 *    exactly that about its own axis.
 * 3. The left arm fitted to the mirrored target and the reflected demand takes the
 *    right arm's clinical angles.
 * 4. With the right wrist's twist zero moved 15 degrees by its rest frame, the
 *    hand still reaches a demand turned 12 degrees about the forearm.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers wrist rotation demands, the distal twist share, mirror symmetry and a changed wrist rest frame.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the prepared chain fit readers on a resolved stock arm with world targets and three demand axes, then resolves returned poses for orientation comparisons.
 * @evidence contracts/development/testing.md#independent-expectations The demand is turned 12 degrees about known axes. Only the parallel component consumes full forearm twist. Mirroring the geometry and demand fixes the corresponding clinical angles, and a rest-frame offset must preserve the imposed world demand.
 */
export async function test_engine_kinematics_fit_chain_to_target(): Promise<void> {
  const { skeleton } = await humanFixture("m-average");
  const topology: IAutoMovieSkeletonTopology =
    AutoMovieEngineKinematics.indexSkeletonTopology(skeleton);
  const rest: IAutoMoviePose = {
    skeleton: skeleton.id,
    root: null,
    joints: [],
  };
  const fixed = {
    skeleton,
    topology,
    jointAxes: AutoMovieEngineHumanoidJointAxes,
    restFrames: AutoMovieEngineHumanoidRestFrame,
  };
  const rightChain = {
    upper: "rightUpperArm",
    lower: "rightLowerArm",
    effector: "rightHand",
  } as const;
  const leftChain = {
    upper: "leftUpperArm",
    lower: "leftLowerArm",
    effector: "leftHand",
  } as const;
  const rig = AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
    fixed.skeleton,
    fixed.jointAxes,
    fixed.restFrames,
    fixed.topology,
  );
  const frames = rig.prepareBones([
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
  ]).resolve;
  const authored: IAutoMoviePose = {
    ...rest,
    joints: [{ bone: "rightHand", flexion: -20, abduction: -10, twist: 0 }],
  };
  function mirror(pose: IAutoMoviePose): IAutoMoviePose {
    return {
      ...pose,
      joints: pose.joints.map(
        (j: IAutoMovieJointPose): IAutoMovieJointPose => ({
          ...j,
          bone: TWINS[j.bone] ?? j.bone,
        }),
      ),
    };
  }
  function reflect(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
    return {
      x: q.x,
      y: -q.y,
      z: -q.z,
      w: q.w,
    };
  }
  function twist(pose: IAutoMoviePose): number {
    return (
      pose.joints.find(
        (j: IAutoMovieJointPose): boolean => j.bone === "rightLowerArm",
      )?.twist ?? 0
    );
  }

  const shoulder: IAutoMovieVector3 = frames(rest)[0]!.worldPosition;
  const reach: IAutoMovieVector3 = AutoMovieEngineVector3.add(shoulder, {
    x: -0.1,
    y: -0.15,
    z: 0.35,
  });
  const entry: IAutoMoviePose =
    AutoMovieEngineMotionKinematics.prepareFitChainToTarget({
      ...fixed,
      pose: authored,
      chain: rightChain,
    })(reach);
  const rightSource =
    AutoMovieEngineMotionKinematics.prepareSeededChainFitSource(
      {
        ...fixed,
        pose: entry,
        chain: rightChain,
      },
      undefined,
      rig,
    );
  const leftSource =
    AutoMovieEngineMotionKinematics.prepareSeededChainFitSource(
      {
        ...fixed,
        pose: mirror(entry),
        chain: leftChain,
      },
      undefined,
      rig,
    );
  const mirroredReach: IAutoMovieVector3 = { ...reach, x: -reach.x };
  const before: IAutoMovieResolvedBone[] = frames(entry);
  const hand: IAutoMovieQuaternion = before[2]!.worldRotation;
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(
      before[1]!.worldRotation,
      AutoMovieEngineHumanoidJointAxes.rightLowerArm!.twist,
    ),
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(axis, { x: 0, y: 1, z: 0 }),
  );
  const forearmTurn: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis)(-12);
  const acrossTurn: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(across)(12);
  const diagonalTurn: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.add(axis, across),
      ),
    )(12);
  const entryTwist: number = twist(entry);
  const demands: readonly IAutoMovieQuaternion[] = [
    forearmTurn,
    acrossTurn,
    diagonalTurn,
  ];

  TestValidator.predicate(
    "the wrist takes each demand, the twist its share, the fit mirrored",
    demands.every((turn: IAutoMovieQuaternion): boolean => {
      const demand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(turn, hand),
      );
      const solved: IAutoMoviePose =
        AutoMovieEngineMotionKinematics.prepareSolveSeededChainFit(
          AutoMovieEngineMotionKinematics.bindSeededChainFit(rightSource, {
            effectorRotation: demand,
          }),
        )(reach).pose;
      const moved: number = Math.abs(twist(solved) - entryTwist);
      const left: IAutoMoviePose =
        AutoMovieEngineMotionKinematics.prepareSolveSeededChainFit(
          AutoMovieEngineMotionKinematics.bindSeededChainFit(leftSource, {
            effectorRotation: reflect(demand),
          }),
        )(mirroredReach).pose;
      const expected: IAutoMoviePose = mirror(solved);
      function angle(
        pose: IAutoMoviePose,
        bone: AutoMovieHumanoidBone,
        key: "flexion" | "abduction" | "twist",
      ): number {
        return (
          pose.joints.find(
            (j: IAutoMovieJointPose): boolean => j.bone === bone,
          )?.[key] ?? 0
        );
      }
      return (
        (AutoMovieEngineQuaternion.angle(
          frames(solved)[2]!.worldRotation,
          demand,
        ) *
          180) /
          Math.PI <=
          TURN &&
        moved <= 12 + TURN &&
        (turn !== forearmTurn || nclose(moved, 12, TURN)) &&
        (
          [
            "leftUpperArm",
            "leftLowerArm",
            "leftHand",
          ] satisfies AutoMovieHumanoidBone[]
        ).every((bone: AutoMovieHumanoidBone): boolean =>
          (
            ["flexion", "abduction", "twist"] satisfies (
              | "flexion"
              | "abduction"
              | "twist"
            )[]
          ).every((key: "flexion" | "abduction" | "twist"): boolean =>
            nclose(angle(left, bone, key), angle(expected, bone, key), MIRROR),
          ),
        )
      );
    }),
  );

  // 4. A wrist whose rest frame moves its twist's clinical zero off the rig's
  // still takes the demand: the zero's sine enters the twist equation.
  const offset = {
    ...AutoMovieEngineHumanoidRestFrame,
    rightHand: {
      ...AutoMovieEngineHumanoidRestFrame.rightHand,
      twist: { sign: 1, neutral: 15 } satisfies IAutoMovieAxisFrame,
    },
  };
  const located = AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
    fixed.skeleton,
    fixed.jointAxes,
    offset,
    fixed.topology,
  ).prepareBones(["rightHand"]).resolve;
  const offsetSource = { ...fixed, chain: rightChain, restFrames: offset };
  const seated: IAutoMoviePose =
    AutoMovieEngineMotionKinematics.prepareFitChainToTarget({
      ...offsetSource,
      pose: authored,
    })(reach);
  const held: IAutoMovieQuaternion = located(seated)[0]!.worldRotation;
  const asked: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(forearmTurn, held),
  );
  const turned: IAutoMoviePose =
    AutoMovieEngineMotionKinematics.prepareFitChainToTarget({
      ...offsetSource,
      pose: seated,
      effectorRotation: asked,
    })(reach);
  TestValidator.predicate(
    "an offset wrist zero still takes the demand",
    (AutoMovieEngineQuaternion.angle(located(turned)[0]!.worldRotation, asked) *
      180) /
      Math.PI <=
      TURN,
  );
}
