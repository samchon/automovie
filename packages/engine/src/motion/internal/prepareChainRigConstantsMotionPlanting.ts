import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMovieJointRotationFrame,
  IAutoMoviePrepareChainRigConstants,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineHumanoidJointAxes } from "../../kinematics/AutoMovieEngineHumanoidJointAxes";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineSwingTwistRange } from "../../kinematics/AutoMovieEngineSwingTwistRange";
import { prepareHingedArmSpan } from "../../kinematics/internal/prepareHingedArmSpan";
import {
  jointToQuaternionOnBasisKinematicsJointRotation,
} from "../../kinematics/internal/jointToQuaternionOnBasisKinematicsJointRotation";
import {
  normalizeJointAxesKinematics,
} from "../../kinematics/internal/normalizeJointAxesKinematics";
import {
  prepareJointRomOvershootKinematics,
} from "../../kinematics/internal/prepareJointRomOvershootKinematics";
import {
  skeletonJointAxesKinematics,
} from "../../kinematics/internal/skeletonJointAxesKinematics";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineJointRomScan } from "../../rom/internal/AutoMovieEngineJointRomScan";
import {
  getConstraintKinematics,
} from "../../rom/internal/getConstraintKinematics";
import { AutoMovieEngineMotionDistalTwist } from "../AutoMovieEngineMotionDistalTwist";
import { AutoMovieEngineMotionJointProjection } from "../AutoMovieEngineMotionJointProjection";

/*
 * The part of a chain fit's rig that the rig alone fixes: what
 * `prepareChainFitRig` reads of the skeleton, the merged clinical axes, the
 * rest frames and the chain's pose-independent records, and nothing of a source
 * pose, a goal or a target.
 *
 * A fit of one request builds it for itself. A chain's rig constants
 * (`prepareChainConstants`) are built with one, for the clinical tables given
 * there, and a chain placed from those constants (`placeChainPlant`) carries it
 * to its fit, which must pass those same tables.
 *
 * Every member of the chain's three joints is prepared here; a bone outside the
 * chain is computed directly where it is asked for.
 * Parameter props: The rig, the chain and the merged clinical tables, unchanged for
 * the record's life.
 * Parameter fixed: The chain's pose-independent records: its two joints' domains
 * and its fixed lower-to-effector rotation. Null for a chain that could not
 * be prepared, whose domains and effector rest are then read from the
 * skeleton as `prepareChainFitRig` read them.
 * Returns: The rig-only members and the fixed hinge span.
 */
export function prepareChainRigConstantsMotionPlanting(
  props: Pick<
    IAutoMovieFitChainToTargetProps,
    "skeleton" | "chain" | "jointAxes" | "restFrames"
  >,
  fixed: IAutoMoviePrepareChainRigConstants.IFixed | null,
): IAutoMoviePrepareChainRigConstants.IRig {
  function recordOf(bone: AutoMovieHumanoidBone): IAutoMovieBone | undefined {
    return props.skeleton.bones.find(
      (candidate: IAutoMovieBone): boolean => candidate.bone === bone,
    );
  }
  function domainOf(
    bone: AutoMovieHumanoidBone,
  ): IAutoMovieJointRotationDomain {
    return fixed !== null && bone === props.chain.upper
      ? fixed.upperDomain
      : fixed !== null && bone === props.chain.lower
        ? fixed.lowerDomain
        : {
            bone,
            constraint: getConstraintKinematics(bone, recordOf(bone)?.constraint ?? null),
          };
  }
  function basisOf(
    bone: AutoMovieHumanoidBone,
    path: string,
  ): IAutoMovieJointAxes {
    return normalizeJointAxesKinematics(
      props.jointAxes?.[bone] ?? AutoMovieEngineDefaultJointAxes,
      path,
    );
  }
  const clampAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    skeletonJointAxesKinematics(props.skeleton, AutoMovieEngineHumanoidJointAxes);

  /*
   * The swing-twist frame of a gated bone, prepared with its region.
   */
  function rangeOf(
    bone: AutoMovieHumanoidBone,
    domain: IAutoMovieJointRotationDomain,
    axes: IAutoMovieJointAxes | undefined,
  ): IAutoMovieJointRotationFrame | undefined {
    const constraint: IAutoMovieJointRotationDomain["constraint"] =
      domain.constraint;
    if (
      constraint === null ||
      constraint.swingTwist === undefined ||
      constraint.swingTwist === null
    )
      return undefined;
    const frame: IAutoMovieJointRotationFrame | undefined =
      AutoMovieEngineSwingTwistRange.fromAxes(bone, axes);
    return frame === undefined
      ? undefined
      : AutoMovieEngineSwingTwistRange.prepare(bone, frame, constraint);
  }
  function prepareJoint(bone: AutoMovieHumanoidBone): IJoint {
    const record: IAutoMovieBone | undefined = recordOf(bone);
    const domain: IAutoMovieJointRotationDomain = domainOf(bone);
    const frame: IAutoMovieRestFrame | undefined = props.restFrames?.[bone];
    return {
      bone,
      record,
      domain,
      basis: basisOf(bone, "jointToQuaternion axes"),
      frame,
      compose: jointToQuaternionOnBasisKinematicsJointRotation.prepare(
        basisOf(bone, "jointToQuaternion axes"),
        frame,
      ),
      clamp: AutoMovieEngineKinematics.clampJointToSkeletonResolved(
        bone,
        record,
        (): IAutoMovieJointRotationFrame | undefined =>
          rangeOf(bone, domain, clampAxes[bone]),
      ),
      overshoot: prepareJointRomOvershootKinematics(bone, domain.constraint),
      rotatedOvershoot: AutoMovieEngineJointRomScan.prepareRotatedJointRomScan(
        bone,
        domain.constraint,
      ),
    };
  }
  const joints: IJoint[] = [
    props.chain.upper,
    props.chain.lower,
    props.chain.effector,
  ].map(prepareJoint);
  function jointOf(bone: AutoMovieHumanoidBone): IJoint {
    return (
      joints.find((candidate: IJoint): boolean => candidate.bone === bone) ??
      prepareJoint(bone)
    );
  }

  const effectorRest: IAutoMovieQuaternion =
    fixed?.effectorBaseRotation ??
    jointOf(props.chain.effector).record?.rest.rotation ??
    AutoMovieEngineQuaternion.identity();
  const effector: IJoint = jointOf(props.chain.effector);
  const project: IAutoMoviePrepareJointRotationProjection.IProjector = AutoMovieEngineMotionJointProjection.prepare({
    domain: effector.domain,
    basis: effector.basis,
    frame: props.restFrames?.[props.chain.effector],
    clamp: effector.clamp,
  });
  const distal: AutoMovieEngineMotionDistalTwist.IPrepared =
    AutoMovieEngineMotionDistalTwist.prepare({
      effectorRest,
      effectorBasis: effector.basis,
      effectorFrame: props.restFrames?.[props.chain.effector],
    });
  const restInverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(effectorRest);
  const upperRange: IAutoMovieJointRotationFrame | undefined = rangeOf(
    props.chain.upper,
    jointOf(props.chain.upper).domain,
    AutoMovieEngineHumanoidJointAxes[props.chain.upper],
  );
  const rig: IAutoMoviePrepareChainRigConstants.IRig = {
    span:
      fixed === null
        ? null
        : prepareHingedArmSpan({
            midOffset: fixed.lowerOffset,
            midRest: fixed.lowerRotation,
            endOffset: fixed.effectorOffset,
            hinge: (
              props.jointAxes?.[props.chain.lower] ??
              AutoMovieEngineDefaultJointAxes
            ).flexion,
          }),
    bone: (bone: AutoMovieHumanoidBone): IAutoMovieBone | undefined =>
      jointOf(bone).record,
    domain: (bone: AutoMovieHumanoidBone): IAutoMovieJointRotationDomain =>
      jointOf(bone).domain,
    basis: (bone: AutoMovieHumanoidBone, path: string): IAutoMovieJointAxes =>
      joints.some((candidate: IJoint): boolean => candidate.bone === bone)
        ? jointOf(bone).basis
        : basisOf(bone, path),
    composer: (
      bone: AutoMovieHumanoidBone,
      frame: IAutoMovieRestFrame | undefined,
    ): ( joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>, ) => IAutoMovieQuaternion => {
      const joint: IJoint = jointOf(bone);
      return joint.frame === frame
        ? joint.compose
        : jointToQuaternionOnBasisKinematicsJointRotation.prepare(joint.basis, frame);
    },
    jointBasis: (
      bone: AutoMovieHumanoidBone,
      path: string,
    ): IAutoMovieJointAxes =>
      joints.some((candidate: IJoint): boolean => candidate.bone === bone)
        ? jointOf(bone).basis
        : basisOf(bone, path),
    clamp: (
      bone: AutoMovieHumanoidBone,
    ): ((joint: IAutoMovieJointPose) => IAutoMovieJointPose) =>
      jointOf(bone).clamp,
    overshoot: (
      bone: AutoMovieHumanoidBone,
    ): ((
      joint: IAutoMovieJointPose,
      rotation?: IAutoMovieQuaternion,
    ) => number) => jointOf(bone).overshoot,
    rotatedOvershoot: (
      bone: AutoMovieHumanoidBone,
    ): ((rotation: IAutoMovieQuaternion) => number) | null =>
      jointOf(bone).rotatedOvershoot,
    effectorProjection: (): IAutoMoviePrepareJointRotationProjection.IProjector => project,
    effectorRestInverse: (): IAutoMovieQuaternion => restInverse,
    distalTwist: (): AutoMovieEngineMotionDistalTwist.IPrepared => distal,
    hingeRange: (
      read: () => IPrepareChainRigConstantsHingeRangeReadResult | null,
    ): IPrepareChainRigConstantsHingeRangeResult | null => read(),
    upperRange,
  };
  return rig;
}

/*
 * One chain joint's rig-only members, prepared with the rig.
 */
interface IJoint {
  /*
   * The joint's bone.
   */
  bone: AutoMovieHumanoidBone;

  /*
   * The skeleton's record of the bone, when it has one.
   */
  record: IAutoMovieBone | undefined;

  /*
   * The bone's domain.
   */
  domain: IAutoMovieJointRotationDomain;

  /*
   * The bone's normalized clinical axes.
   */
  basis: IAutoMovieJointAxes;

  /*
   * The rest frame its composer was prepared on.
   */
  frame: IAutoMovieRestFrame | undefined;

  /*
   * The bone's record composer on that frame.
   */
  compose: ( joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>, ) => IAutoMovieQuaternion;

  /*
   * The bone's ROM clamp.
   */
  clamp: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;

  /*
   * The bone's ROM overshoot scorer.
   */
  overshoot: (
    joint: IAutoMovieJointPose,
    rotation?: IAutoMovieQuaternion,
  ) => number;

  /*
   * The bone's rotation-only overshoot scorer, or null.
   */
  rotatedOvershoot: ((rotation: IAutoMovieQuaternion) => number) | null;
}

interface IPrepareChainRigConstantsHingeRangeReadResult {
  min: number;
  max: number;
}

interface IPrepareChainRigConstantsHingeRangeResult {
  min: number;
  max: number;
}
