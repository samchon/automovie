import type {
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHingedArmSwivel,
  IAutoMovieJointPose,
  IAutoMoviePrepareChainRigConstants,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";
import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import { AutoMovieEngineMotionPlanting } from "../../motion/AutoMovieEngineMotionPlanting";

/**
 * Own lazy rig preparation for every target of one unchanged source chain. Axes
 * must already use skeleton-declared precedence, and a nonnull geometry must
 * belong to the same source root, ancestors, intermediate pose and rig. Every
 * getter is first called at the consumer's original admission site. A supplied
 * fixed rig belongs to the same immutable source without goal fields; only
 * source methods are borrowed, while reference and weight get a new
 * binding-local owner with their original first-use admission. The members the
 * rig alone fixes are `prepareChainRigConstants`'s: the ones a chain placed
 * from its rig constants carries (`IPreparedChainPlant.rig`), or built here for
 * this source.
 */
export function prepareChainFitRig(
  props: Omit<IAutoMovieFitChainToTargetProps, "target">,
  prepared: IAutoMoviePreparedChainPlant | null,
  fixed?: AutoMovieEngineMotionKinematics.IHingedChainFitRig,
): AutoMovieEngineMotionKinematics.IHingedChainFitRig {
  if (fixed !== undefined)
    return { ...fixed, ...prepareReferences(props, fixed) };

  // The rig-only members: those the chain's constants carry when it was
  // placed from them, else this source's own.
  const constant: IAutoMoviePrepareChainRigConstants.IRig =
    prepared?.rig ??
    AutoMovieEngineMotionPlanting.prepareChainRigConstants(props, prepared);
  let held: IAutoMovieJointPose | undefined;
  for (const joint of props.pose.joints)
    if (joint.bone === props.chain.effector) held = joint;
  const heldJoint: IAutoMovieJointPose = held ?? {
    bone: props.chain.effector,
    flexion: null,
    abduction: null,
    twist: null,
  };
  const heldRotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    prepared?.effectorBaseRotation ??
      constant.bone(props.chain.effector)?.rest.rotation ??
      AutoMovieEngineQuaternion.identity(),
    AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      constant.basis(props.chain.effector, "jointToQuaternion axes"),
      props.restFrames?.[props.chain.effector],
    )(heldJoint),
  );
  const heldInverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(heldRotation);
  const hingeGeometry: IAutoMovieHingedArmSwivel.IPrepared | null =
    prepared === null
      ? null
      : AutoMovieEngineHingedArmSwivel.prepare({
          midOffset: prepared.lowerOffset,
          midRest: prepared.lowerRotation,
          endOffset: prepared.effectorOffset,
          hinge: (
            props.jointAxes?.[props.chain.lower] ??
            AutoMovieEngineDefaultJointAxes
          ).flexion,
        })(prepared.upper);
  return {
    bone: constant.bone,
    domain: constant.domain,
    basis: constant.basis,
    jointBasis: constant.jointBasis,
    composer: constant.composer,
    clamp: constant.clamp,
    overshoot: constant.overshoot,
    rotatedOvershoot: constant.rotatedOvershoot,
    effectorProjection: constant.effectorProjection,
    effectorRestInverse: constant.effectorRestInverse,
    distalTwist: constant.distalTwist,
    hingeRange: constant.hingeRange,
    upperRange: constant.upperRange,
    held: (): IAutoMovieJointPose => heldJoint,
    heldRotation: (): IAutoMovieQuaternion => heldRotation,
    heldRotationInverse: (): IAutoMovieQuaternion => heldInverse,
    ...prepareReferences(props, constant),
    hingedGeometry: (): IAutoMovieHingedArmSwivel.IPrepared | null =>
      hingeGeometry,
  };
}

/**
 * Query-local first-record reference and weight; neither belongs to the fixed
 * source rig.
 */
function prepareReferences(
  props: Omit<IAutoMovieFitChainToTargetProps, "target">,
  rig: Pick<AutoMovieEngineMotionKinematics.IHingedChainFitRig, "jointBasis">,
): Pick<
  AutoMovieEngineMotionKinematics.IHingedChainFitRig,
  "reference" | "referenceWeight"
> {
  const { upper: upperBone } = props.chain;
  const upper: IAutoMovieQuaternion | null = referenceRotation(
    props,
    rig,
    upperBone,
  );
  const lower: IAutoMovieQuaternion | null = referenceRotation(
    props,
    rig,
    props.chain.lower,
  );
  const weight: number = props.referenceWeight ?? 1;
  return {
    reference: (bone: AutoMovieHumanoidBone): IAutoMovieQuaternion | null =>
      bone === upperBone ? upper : lower,
    referenceWeight:
      weight < 0
        ? (): never => {
            throw new Error(
              `fitChainToTarget referenceWeight must be non-negative, but was ${weight}`,
            );
          }
        : (): number => weight,
  };
}

/**
 * The reference pose's first record of a chain bone, composed; null where it has
 * none.
 */
function referenceRotation(
  props: Omit<IAutoMovieFitChainToTargetProps, "target">,
  rig: Pick<AutoMovieEngineMotionKinematics.IHingedChainFitRig, "jointBasis">,
  bone: AutoMovieHumanoidBone,
): IAutoMovieQuaternion | null {
  const joint: IAutoMovieJointPose | undefined =
    props.referencePose?.joints.find(
      (candidate: IAutoMovieJointPose): boolean => candidate.bone === bone,
    );
  return joint === undefined
    ? null
    : AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
          rig.jointBasis(bone, "jointToQuaternion axes"),
          props.restFrames?.[bone],
        )(joint),
      );
}
