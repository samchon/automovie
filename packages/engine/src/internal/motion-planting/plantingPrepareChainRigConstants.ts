import { type IAutoMovieFitChainToTargetProps, AutoMovieHumanoidBone, type IAutoMovieBone, type IAutoMovieJointRotationDomain, type IAutoMovieJointAxes, type IAutoMovieJointRotationFrame, type IAutoMovieRestFrame, type IAutoMoviePlantChain, type IAutoMovieQuaternion, type IAutoMoviePrepareJointRotationProjection, type IAutoMoviePrepareChainRigConstants, type IAutoMovieJointPose, type AutoMovieClinicalAxis } from "@automovie/interface";
import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineHumanoidJointAxes } from "../../kinematics/AutoMovieEngineHumanoidJointAxes";
import { readJointRomConstraint } from "../joint-rom/readJointRomConstraint";
import { normalizeClinicalJointAxes } from "../kinematics/joint-axes/normalizeClinicalJointAxes";
import { skeletonJointAxes } from "../kinematics/joint-axes/skeletonJointAxes";
import { prepareClampJointToSkeletonResolved } from "../joint-rom/prepareClampJointToSkeletonResolved";
import { prepareJointRomOvershoot } from "../joint-rom/prepareJointRomOvershoot";
import { prepareRotatedJointRomScan } from "../joint-rom/prepareRotatedJointRomScan";
import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineSwingTwistRange } from "../../kinematics/AutoMovieEngineSwingTwistRange";
import { prepareHingedArmSpan } from "../hinged-arm-fit/prepareHingedArmSpan";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineMotionDistalTwist } from "../../motion/AutoMovieEngineMotionDistalTwist";
import { AutoMovieEngineMotionJointProjection } from "../../motion/AutoMovieEngineMotionJointProjection";

import type { AutoMovieEngineMotionPlanting } from "../../motion/AutoMovieEngineMotionPlanting";
import type { IChainRigJoint } from "./IChainRigJoint";
import type { IPrepareChainRigConstantsHingeRangeReadResult } from "./IPrepareChainRigConstantsHingeRangeReadResult";
import type { IPrepareChainRigConstantsHingeRangeResult } from "./IPrepareChainRigConstantsHingeRangeResult";

/**
 * The part of a chain fit's rig that the rig alone fixes: what
 * `prepareChainFitRig` reads of the skeleton, the merged clinical axes, the
 * rest frames and the chain's pose-independent records, and nothing of a source
 * pose, a goal or a target.
 */
export function plantingPrepareChainRigConstants(
  props: Pick<
    IAutoMovieFitChainToTargetProps,
    "skeleton" | "chain" | "jointAxes" | "restFrames"
  >,
  fixed: AutoMovieEngineMotionPlanting.IChainRigConstantsFixed | null,
): AutoMovieEngineMotionPlanting.IChainRigConstants {
  function recordOf(bone: AutoMovieHumanoidBone): IAutoMovieBone | undefined {
    return props.skeleton.bones.find(
      (candidate: IAutoMovieBone): boolean => candidate.bone === bone,
    );
  }
  function domainOf(
    bone: AutoMovieHumanoidBone,
    record: IAutoMovieBone | undefined,
  ): IAutoMovieJointRotationDomain {
    return fixed !== null && bone === props.chain.upper
      ? fixed.upperDomain
      : fixed !== null && bone === props.chain.lower
        ? fixed.lowerDomain
        : {
            bone,
            constraint: readJointRomConstraint(
              bone,
              record?.constraint ?? null,
            ),
          };
  }
  function basisOf(
    bone: AutoMovieHumanoidBone,
    path: string,
  ): IAutoMovieJointAxes {
    return normalizeClinicalJointAxes(
      props.jointAxes?.[bone] ?? AutoMovieEngineDefaultJointAxes,
      path,
    );
  }
  const clampAxes: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
  > = skeletonJointAxes(
    props.skeleton,
    AutoMovieEngineHumanoidJointAxes,
  );

  /**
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
  function prepareJoint(bone: AutoMovieHumanoidBone): IChainRigJoint {
    const record: IAutoMovieBone | undefined = recordOf(bone);
    const domain: IAutoMovieJointRotationDomain = domainOf(bone, record);
    const frame: IAutoMovieRestFrame | undefined = props.restFrames?.[bone];
    const basis: IAutoMovieJointAxes = basisOf(
      bone,
      "jointToQuaternion axes",
    );
    const range: IAutoMovieJointRotationFrame | undefined = rangeOf(
      bone,
      domain,
      clampAxes[bone],
    );
    return {
      record,
      domain,
      basis,
      frame,
      compose:
        AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
          basis,
          frame,
        ),
      clamp: prepareClampJointToSkeletonResolved(
        bone,
        record,
        (): IAutoMovieJointRotationFrame | undefined => range,
      ),
      overshoot: prepareJointRomOvershoot(
        bone,
        domain.constraint,
      ),
      rotatedOvershoot: prepareRotatedJointRomScan(
        bone,
        domain.constraint,
      ),
    };
  }
  const chain: IAutoMoviePlantChain = props.chain;
  const upper: IChainRigJoint = prepareJoint(chain.upper);
  const lower: IChainRigJoint = prepareJoint(chain.lower);
  const effector: IChainRigJoint = prepareJoint(chain.effector);
  function boundJoint(bone: AutoMovieHumanoidBone): IChainRigJoint | undefined {
    if (bone === chain.upper) return upper;
    if (bone === chain.lower) return lower;
    if (bone === chain.effector) return effector;
    return undefined;
  }
  function jointOf(bone: AutoMovieHumanoidBone): IChainRigJoint {
    return boundJoint(bone) ?? prepareJoint(bone);
  }
  function jointBasis(
    bone: AutoMovieHumanoidBone,
    path: string,
  ): IAutoMovieJointAxes {
    return boundJoint(bone)?.basis ?? basisOf(bone, path);
  }
  const effectorRest: IAutoMovieQuaternion =
    fixed?.effectorBaseRotation ??
    effector.record?.rest.rotation ??
    AutoMovieEngineQuaternion.identity();
  const project: IAutoMoviePrepareJointRotationProjection.IProjector =
    AutoMovieEngineMotionJointProjection.prepare({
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
    upper.domain,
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
    basis: jointBasis,
    composer: (
      bone: AutoMovieHumanoidBone,
      frame: IAutoMovieRestFrame | undefined,
    ): ((
      joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
    ) => IAutoMovieQuaternion) => {
      const joint: IChainRigJoint = jointOf(bone);
      return joint.frame === frame
        ? joint.compose
        : AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
            joint.basis,
            frame,
          );
    },
    jointBasis,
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
    effectorProjection:
      (): IAutoMoviePrepareJointRotationProjection.IProjector => project,
    effectorRestInverse: (): IAutoMovieQuaternion => restInverse,
    distalTwist: (): AutoMovieEngineMotionDistalTwist.IPrepared => distal,
    hingeRange: (
      read: () => IPrepareChainRigConstantsHingeRangeReadResult | null,
    ): IPrepareChainRigConstantsHingeRangeResult | null => read(),
    upperRange,
  };
  return rig;
}
