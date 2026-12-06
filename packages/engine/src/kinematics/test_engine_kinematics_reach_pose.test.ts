import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineSkeletonPose,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A prepared reach solver poses the arm so the hand lands on the target, the
 * elbow turning only about its flexion axis. It extends the arm toward an
 * unreachable target.
 *
 * Fixture: the average adult body (`humanFixtureBody`), resolved with the
 * humanoid axes and rest frames; the left shoulder S at rest, the arm length L
 * the forearm's and hand's rest offsets summed.
 *
 * Scenarios:
 *
 * 1. The fixture's arms have no chain fault.
 * 2. Target S + (0, -0.3, 0.3): the hand lands within 1e-6 and the elbow's
 *    abduction and twist are 0 within 1e-6.
 * 3. Target S + (0, 0, 5): the hand stops at S + (0, 0, L) within 1e-6.
 * 4. Without the left hand bone, null.
 * 5. The prepared rig and the standalone forward-kinematics reader agree on
 *    the reach and rest frames.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers reachable position, extended reach, hinge-only elbow motion, missing hand and prepared FK equivalence.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares reach solvers for a stock rig and a rig missing the effector, then reads returned poses through prepared forward kinematics.
 * @evidence contracts/development/testing.md#independent-expectations Summing the measured fixture segment lengths fixes the shell for the distant target. The nearby target supplies its own endpoint, and a hinge leaves no abduction or twist in the asserted direction.
 */
export async function test_engine_kinematics_reach_pose(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const skeleton: IAutoMovieSkeleton = body.skeleton;
  const resolve = AutoMovieEngineKinematics.prepareResolvePose(
    skeleton,
    AutoMovieEngineHumanoidJointAxes,
    AutoMovieEngineHumanoidRestFrame,
  );
  const rig = AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
    skeleton,
    AutoMovieEngineHumanoidJointAxes,
    AutoMovieEngineHumanoidRestFrame,
  );
  const reach = AutoMovieEngineKinematics.prepareReachPose(skeleton, "left");
  const restPose: IAutoMoviePose = {
    skeleton: skeleton.id,
    root: null,
    joints: [],
  };
  const rest: IAutoMovieResolvedBone[] = resolve(restPose);
  const S: IAutoMovieVector3 = rest.find(
    (b: IAutoMovieResolvedBone): boolean => b.bone === "leftUpperArm",
  )!.worldPosition;
  const hand: number = rest.findIndex(
    (b: IAutoMovieResolvedBone): boolean => b.bone === "leftHand",
  );
  function offset(name: AutoMovieHumanoidBone): number {
    return AutoMovieEngineVector3.length(
      skeleton.bones.find((b: IAutoMovieBone): boolean => b.bone === name)!.rest
        .translation,
    );
  }
  const L: number = offset("leftLowerArm") + offset("leftHand");

  // 1.
  TestValidator.equals(
    "no fault",
    [
      AutoMovieEngineKinematics.armChainFault(skeleton, "left"),
      AutoMovieEngineKinematics.armChainFault(skeleton, "right"),
    ],
    [null, null],
  );

  // 2.
  const target: IAutoMovieVector3 = AutoMovieEngineVector3.add(S, {
    x: 0,
    y: -0.3,
    z: 0.3,
  });
  const pose: IAutoMoviePose = reach(target)!;
  const reached: IAutoMovieResolvedBone[] = resolve(pose);
  TestValidator.predicate(
    "lands",
    AutoMovieEngineVector3.distance(reached[hand]!.worldPosition, target) <=
      1e-6,
  );
  const elbow: IAutoMovieJointPose = pose.joints.find(
    (j: IAutoMovieJointPose): boolean => j.bone === "leftLowerArm",
  )!;
  TestValidator.predicate(
    "hinge",
    Math.abs(elbow.abduction!) <= 1e-6 && Math.abs(elbow.twist!) <= 1e-6,
  );

  // 3.
  const far: IAutoMoviePose = reach(
    AutoMovieEngineVector3.add(S, { x: 0, y: 0, z: 5 }),
  )!;
  TestValidator.predicate(
    "shell",
    AutoMovieEngineVector3.distance(
      resolve(far)[hand]!.worldPosition,
      AutoMovieEngineVector3.add(S, { x: 0, y: 0, z: L }),
    ) <= 1e-6,
  );

  // 4.
  TestValidator.equals(
    "missing hand",
    AutoMovieEngineKinematics.prepareReachPose(
      {
        ...skeleton,
        bones: skeleton.bones.filter(
          (b: IAutoMovieBone): boolean => b.bone !== "leftHand",
        ),
      },
      "left",
    )(target),
    null,
  );

  // 5.
  TestValidator.predicate(
    "prepared pose",
    framesClose(rig.resolve(pose), reached),
  );
  TestValidator.predicate(
    "prepared rest",
    framesClose(AutoMovieEngineSkeletonPose.preparedSkeletonRest(rig), rest),
  );
}

/** Compare the ordered bone identities and all local and world frame fields. */
function framesClose(
  actual: IAutoMovieResolvedBone[],
  expected: IAutoMovieResolvedBone[],
): boolean {
  // The readers compose the same rigid transforms in parent-first order.
  const rounding: number = 1e-12;
  return (
    actual.length === expected.length &&
    actual.every((frame: IAutoMovieResolvedBone, i: number): boolean => {
      const other: IAutoMovieResolvedBone = expected[i]!;
      return (
        frame.bone === other.bone &&
        vclose(frame.worldPosition, other.worldPosition, rounding) &&
        qclose(frame.worldRotation, other.worldRotation, rounding) &&
        qclose(frame.localRotation, other.localRotation, rounding)
      );
    })
  );
}
