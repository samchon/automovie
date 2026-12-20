import { prepareClampJointToSkeletonResolved } from "../joint-rom/prepareClampJointToSkeletonResolved";
import { AutoMovieGeometryDefaultJointAxes } from "../../kinematics/joint/AutoMovieGeometryDefaultJointAxes";
import { AutoMovieGeometryHingedArmFitOperations } from "../../operations/AutoMovieGeometryHingedArmFitOperations";
import { AutoMovieGeometryHumanoidJointAxes } from "../../kinematics/joint/AutoMovieGeometryHumanoidJointAxes";
import { AutoMovieGeometryJointRomOperations } from "../../operations/AutoMovieGeometryJointRomOperations";
import { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometrySwingTwistRange } from "../../kinematics/joint/AutoMovieGeometrySwingTwistRange";
import type {
  AutoMovieHumanoidBone,
  AutoMovieClinicalAxis,
  IAutoMovieBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMovieJointRotationFrame,
  IAutoMoviePlantChain,
  IAutoMoviePrepareChainRigConstants,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieGeometryMotionDistalTwist } from "../../motion/chain/AutoMovieGeometryMotionDistalTwist";
import { AutoMovieGeometryMotionJointProjection } from "../../motion/chain/AutoMovieGeometryMotionJointProjection";
import type { AutoMovieGeometryChainPlant } from "../../motion/chain/AutoMovieGeometryChainPlant";

import { prepareRotatedJointRomScan } from "../joint-rom/prepareRotatedJointRomScan";
import { AutoMovieGeometryJointRomOperations as SharedJointRom } from "../../operations/AutoMovieGeometryJointRomOperations";
const readJointRomConstraint = SharedJointRom.readJointRomConstraint;

import type { IChainRigJoint } from "./IChainRigJoint";
import type { IPrepareChainRigConstantsHingeRangeReadResult } from "./IPrepareChainRigConstantsHingeRangeReadResult";
import type { IPrepareChainRigConstantsHingeRangeResult } from "./IPrepareChainRigConstantsHingeRangeResult";

const prepareHingedArmSpan = AutoMovieGeometryHingedArmFitOperations.prepareHingedArmSpan;
const prepareJointRomOvershoot = AutoMovieGeometryJointRomOperations.prepareJointRomOvershoot;
const normalizeClinicalJointAxes = AutoMovieGeometryKinematicsOperations.normalizeClinicalJointAxes;
const skeletonJointAxes = AutoMovieGeometryKinematicsOperations.skeletonJointAxes;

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
  fixed: AutoMovieGeometryChainPlant.IChainRigConstantsFixed | null,
): AutoMovieGeometryChainPlant.IChainRigConstants {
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
      props.jointAxes?.[bone] ?? AutoMovieGeometryDefaultJointAxes,
      path,
    );
  }
  const clampAxes: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
  > = skeletonJointAxes(props.skeleton, AutoMovieGeometryHumanoidJointAxes);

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
      AutoMovieGeometrySwingTwistRange.fromAxes(bone, axes);
    return frame === undefined
      ? undefined
      : AutoMovieGeometrySwingTwistRange.prepare(bone, frame, constraint);
  }
  function prepareJoint(bone: AutoMovieHumanoidBone): IChainRigJoint {
    const record: IAutoMovieBone | undefined = recordOf(bone);
    const domain: IAutoMovieJointRotationDomain = domainOf(bone, record);
    const frame: IAutoMovieRestFrame | undefined = props.restFrames?.[bone];
    const basis: IAutoMovieJointAxes = basisOf(bone, "jointToQuaternion axes");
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
        AutoMovieGeometryKinematicsJointRotation.prepareJointToQuaternionOnBasis(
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
    AutoMovieGeometryQuaternion.identity();
  const project: IAutoMoviePrepareJointRotationProjection.IProjector =
    AutoMovieGeometryMotionJointProjection.prepare({
      domain: effector.domain,
      basis: effector.basis,
      frame: props.restFrames?.[props.chain.effector],
      clamp: effector.clamp,
    });
  const distal: AutoMovieGeometryMotionDistalTwist.IPrepared =
    AutoMovieGeometryMotionDistalTwist.prepare({
      effectorRest,
      effectorBasis: effector.basis,
      effectorFrame: props.restFrames?.[props.chain.effector],
    });
  const restInverse: IAutoMovieQuaternion =
    AutoMovieGeometryQuaternion.inverse(effectorRest);
  const upperRange: IAutoMovieJointRotationFrame | undefined = rangeOf(
    props.chain.upper,
    upper.domain,
    AutoMovieGeometryHumanoidJointAxes[props.chain.upper],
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
              AutoMovieGeometryDefaultJointAxes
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
        : AutoMovieGeometryKinematicsJointRotation.prepareJointToQuaternionOnBasis(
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
    distalTwist: (): AutoMovieGeometryMotionDistalTwist.IPrepared => distal,
    hingeRange: (
      read: () => IPrepareChainRigConstantsHingeRangeReadResult | null,
    ): IPrepareChainRigConstantsHingeRangeResult | null => read(),
    upperRange,
  };
  return rig;
}
