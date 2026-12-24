import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHingedArmSwivel,
  IAutoMovieJointPose,
  IAutoMoviePrepareChainRigConstants,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import type { IReference } from "./prepare-chain-fit/IReference";
import type { IStage } from "./prepare-chain-fit/IStage";
import { prepareChainFitReferences } from "./prepare-chain-fit/prepareChainFitReferences";

/**
 * Own the rig of every target of one unchanged source chain: the stage's
 * rig-only readers (`prepareChainRigConstants`), the source's held effector
 * record and rotation, the swivel geometry under the source's root frame and
 * the reference. Axes must already use skeleton-declared precedence, and a
 * nonnull geometry must belong to the same source root, ancestors,
 * intermediate pose and rig. A supplied fixed rig belongs to the same
 * immutable source without goal fields; only its source members are borrowed,
 * while the reference and weight get a binding-local owner with their
 * original first-use admission.
 *
 * @param props The source request.
 * @param prepared The chain placed under the source pose; null for none.
 * @param stage The chain's rig stage.
 * @param reference The articulation the fit stays near.
 * @param fixed The rig of the same source under other goal options.
 * @returns The rig.
 */
export function prepareChainFitRig(
  props: Pick<
    IAutoMovieFitChainToTargetProps,
    "pose" | "chain" | "restFrames"
  >,
  prepared: IAutoMoviePreparedChainPlant | null,
  stage: IStage,
  reference: IReference,
  fixed?: AutoMovieGeometryMotionKinematics.IHingedChainFitRig,
): AutoMovieGeometryMotionKinematics.IHingedChainFitRig {
  if (fixed !== undefined)
    return { ...fixed, ...prepareChainFitReferences(props, fixed, reference) };
  const constant: IAutoMoviePrepareChainRigConstants.IRig = stage.constants;
  let held: IAutoMovieJointPose | undefined;
  for (const joint of props.pose.joints)
    if (joint.bone === props.chain.effector) held = joint;
  const heldJoint: IAutoMovieJointPose = held ?? {
    bone: props.chain.effector,
    flexion: null,
    abduction: null,
    twist: null,
  };
  const heldRotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    prepared?.effectorBaseRotation ??
      constant.bone(props.chain.effector)?.rest.rotation ??
      AutoMovieGeometryQuaternion.identity(),
    constant.composer(
      props.chain.effector,
      props.restFrames?.[props.chain.effector],
    )(heldJoint),
  );
  const heldInverse: IAutoMovieQuaternion =
    AutoMovieGeometryQuaternion.inverse(heldRotation);
  const hingeGeometry: IAutoMovieHingedArmSwivel.IPrepared | null =
    prepared === null || stage.swivel === null
      ? null
      : stage.swivel(prepared.upper);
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
    ...prepareChainFitReferences(props, constant, reference),
    hingedGeometry: (): IAutoMovieHingedArmSwivel.IPrepared | null =>
      hingeGeometry,
  };
}
