import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSwingTwistRange,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMovieJointRotationFrame,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanJointTriple } from "../humanJointTriple";
import { readHumanBone } from "../readHumanBone";

/**
 * The wrist solve. The rest, axes, domain, decomposition and clamp are the
 * body's; the local quaternion and decompose-then-clamp run on every incoming
 * attitude, with first-bone rest/constraint and last-declared axes precedence.
 */
export function prepareWrist(
  body: IAutoMovieMotionHumanBody,
  hand: AutoMovieHumanoidBone,
): (
  forearm: IAutoMovieQuaternion,
  rotation: IAutoMovieQuaternion,
) => [number, number, number] {
  // The hand's rest, axes, rotation domain and range clamp, prepared once.
  const found: IAutoMovieBone | undefined = readHumanBone(body, hand);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    found?.rest.rotation ?? AutoMovieEngineQuaternion.identity(),
  );
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    AutoMovieEngineKinematics.skeletonJointAxes(
      body.skeleton,
      AutoMovieEngineHumanoidJointAxes,
    );
  const domain: IAutoMovieJointRotationDomain = {
    bone: hand,
    constraint: AutoMovieEngineKinematics.getConstraint(
      hand,
      found?.constraint ?? null,
    ),
  };
  const decompose: ReturnType<
    typeof AutoMovieEngineKinematics.prepareDecomposeJointRotation
  > = AutoMovieEngineKinematics.prepareDecomposeJointRotation(
    axes[hand],
    AutoMovieEngineHumanoidRestFrame[hand],
    domain,
  );
  const clamp: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    AutoMovieEngineKinematics.prepareClampJointToSkeletonResolved(
      hand,
      found,
      (): IAutoMovieJointRotationFrame | undefined =>
        domain.constraint === null ||
        domain.constraint.swingTwist === undefined ||
        domain.constraint.swingTwist === null
          ? undefined
          : AutoMovieEngineSwingTwistRange.fromAxes(hand, axes[hand]),
    );
  return (
    forearm: IAutoMovieQuaternion,
    rotation: IAutoMovieQuaternion,
  ): [number, number, number] => {
    const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        inverse,
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(forearm),
          rotation,
        ),
      ),
    );
    const angles: ReturnType<typeof decompose> = decompose(local);
    const joint: IAutoMovieJointPose = clamp({
      bone: hand,
      flexion: angles.flexion,
      abduction: angles.abduction,
      twist: angles.twist,
    });
    return humanJointTriple(joint);
  };
}
