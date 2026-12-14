import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieSwivelNear,
} from "@automovie/interface";

import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineMotionDistalTwist } from "../../motion/AutoMovieEngineMotionDistalTwist";
import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import type { IHingedRotationModel } from "./IHingedRotationModel";
import { prepareHingedRotationModel } from "./prepareHingedRotationModel";

/**
 * Prepare the scores of the displayed effector-rotation error of one chain's
 * hinged candidates.
 */
export function kinematicsPrepareFitHingedRotationError(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  prepared: IAutoMoviePreparedChainPlant,
  axes: IAutoMovieJointAxes,
  rotation: IAutoMovieQuaternion,
  rig: (AutoMovieEngineMotionKinematics.IHingedChainFitRig) | undefined,
  model: IHingedRotationModel = prepareHingedRotationModel(
    source,
    prepared,
    axes,
    rig,
  ),
): AutoMovieEngineMotionKinematics.IHingedRotationError {
  const { lower: lowerBone, effector } = source.chain;

  const rest: IAutoMovieQuaternion = prepared.effectorBaseRotation;
  const wanted: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.normalize(rotation);
  let held: IAutoMovieJointPose = rig?.held() ?? {
    bone: effector,
    flexion: null,
    abduction: null,
    twist: null,
  };
  if (rig === undefined)
    for (const joint of source.pose.joints)
      if (joint.bone === effector) held = joint;
  const effectorHeld: IAutoMovieJointPose = held;
  const {
    effectorBasis, effectorFrame, restInverse, clampLower, project,
    decomposeLower, composeLower, untwisted, twist,
  }: IHingedRotationModel = model;

  // The held world rotation and its inverse: the rig's own, or composed here.
  const heldRotation: IAutoMovieQuaternion =
    rig?.heldRotation() ??
    AutoMovieEngineQuaternion.multiply(
      rest,
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        effectorBasis,
        effectorFrame,
      )(effectorHeld),
    );
  const heldInverse: IAutoMovieQuaternion =
    rig?.heldRotationInverse() ??
    AutoMovieEngineQuaternion.inverse(heldRotation);
  return (
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
    preparedAbove?: IAutoMovieQuaternion,
    near?: IAutoMovieSwivelNear,
  ): number => {
    const above: IAutoMovieQuaternion =
      preparedAbove ??
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          prepared.upper.worldRotation,
          upper,
        ),
        prepared.lowerRotation,
      );
    const joint: IAutoMovieJointPose = {
      bone: lowerBone,
      ...decomposeLower(lower),
    };
    const result: AutoMovieEngineMotionDistalTwist.IResult | null =
      twist === null
        ? null
        : twist({
            joint,
            effector: effectorHeld,
            above,
            rotation,
            ...(near?.twist === undefined ? {} : { reference: near.twist }),
            readArticulated: (): IAutoMovieQuaternion => composeLower(joint),
            readUntwisted: (): IAutoMovieQuaternion =>
              composeLower({ ...joint, twist: untwisted }),
            readHeldRotation: (): IAutoMovieQuaternion => heldRotation,
            readHeldInverse: (): IAutoMovieQuaternion => heldInverse,
          });
    const projected: AutoMovieEngineMotionDistalTwist.IProjection | undefined =
      result?.projection;
    const mid: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      above,
      composeLower(result === null ? clampLower({ ...joint }) : result.joint),
    );
    const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        restInverse,
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(mid),
          rotation,
        ),
      ),
    );
    // The selected distal score already projected this exact demand. The
    // actual clamped lower joint is recomposed; reuse only component equality,
    // since it may differ from the raw articulation used by a score.
    const selected: IAutoMovieQuaternion =
      projected !== undefined &&
      Object.is(projected.local.x, local.x) &&
      Object.is(projected.local.y, local.y) &&
      Object.is(projected.local.z, local.z) &&
      Object.is(projected.local.w, local.w)
        ? projected.quaternion
        : project.withQuaternion(local).quaternion;
    const shown: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(mid, rest),
      selected,
    );
    return (
      (AutoMovieEngineQuaternion.angleAfterNormalize(shown, wanted) * 180) /
      Math.PI
    );
  };
}
