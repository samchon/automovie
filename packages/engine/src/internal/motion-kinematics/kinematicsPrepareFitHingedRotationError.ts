import type {
  IAutoMovieBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
  IAutoMovieSwivelNear,
} from "@automovie/interface";

import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineMotionDistalTwist } from "../../motion/AutoMovieEngineMotionDistalTwist";
import { AutoMovieEngineMotionJointProjection } from "../../motion/AutoMovieEngineMotionJointProjection";
import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import { prepareClampJointToSkeletonOf } from "../joint-rom/prepareClampJointToSkeletonOf";
import { prepareToClinicalAngle } from "../joint-rom/prepareToClinicalAngle";
import { readJointRomConstraint } from "../joint-rom/readJointRomConstraint";
import { basisOf } from "../motion-frame/basisOf";

interface IHingedRotationErrorRigCache {
  readonly lowerBone: IAutoMovieFitChainToTargetProps["chain"]["lower"];
  readonly effector: IAutoMovieFitChainToTargetProps["chain"]["effector"];
  readonly lowerBasis: IAutoMovieJointAxes;
  readonly lowerFrame: IAutoMovieRestFrame | undefined;
  readonly lowerConstraint: IAutoMoviePreparedChainPlant["lowerDomain"]["constraint"];
  readonly effectorBasis: IAutoMovieJointAxes;
  readonly effectorFrame: IAutoMovieRestFrame | undefined;
  readonly effectorRest: IAutoMovieQuaternion;
  readonly restInverse: IAutoMovieQuaternion;
  readonly skeleton: IAutoMovieFitChainToTargetProps["skeleton"];
  readonly clampLower: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;
  readonly clampEffector: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;
  readonly project: IAutoMoviePrepareJointRotationProjection.IProjector;
  readonly preparedEffector: AutoMovieEngineMotionDistalTwist.IPrepared;
  readonly decomposeLower: (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles;
  readonly composeLower: AutoMovieEngineKinematicsJointRotation.IComposer;
  readonly untwisted: number | null;
  readonly twist:
    | ((
        request: AutoMovieEngineMotionDistalTwist.IRequest,
      ) => AutoMovieEngineMotionDistalTwist.IResult)
    | null;
}

const ROTATION_ERROR_RIG_CACHE: WeakMap<
  object,
  IHingedRotationErrorRigCache
> = new WeakMap();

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
): AutoMovieEngineMotionKinematics.IHingedRotationError {
  const { lower: lowerBone, effector } = source.chain;

  // The rig's records of the two bones, read off the skeleton without a rig.
  let lowerRecord: IAutoMovieBone | undefined;
  let effectorRecord: IAutoMovieBone | undefined = rig?.bone(effector);
  if (rig === undefined)
    for (const bone of source.skeleton.bones)
      if (bone.bone === lowerBone && lowerRecord === undefined)
        lowerRecord = bone;
      else if (bone.bone === effector && effectorRecord === undefined)
        effectorRecord = bone;
  const rest: IAutoMovieQuaternion = prepared.effectorBaseRotation;
  const lowerBasis: IAutoMovieJointAxes =
    rig?.basis(lowerBone, "decomposeJointRotation axes") ??
    basisOf(lowerRecord?.axes ?? axes);
  const effectorBasis: IAutoMovieJointAxes =
    rig?.basis(effector, "decomposeJointRotation axes") ??
    basisOf(effectorRecord?.axes ?? source.jointAxes?.[effector]);
  const wanted: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.normalize(rotation);
  const lowerFrame: IAutoMovieRestFrame | undefined =
    source.restFrames?.[lowerBone];
  const effectorFrame: IAutoMovieRestFrame | undefined =
    source.restFrames?.[effector];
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
  const clampLower: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    rig?.clamp(lowerBone) ??
    prepareClampJointToSkeletonOf(
      lowerBone,
      source.skeleton,
    );
  const clampEffector: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    rig?.clamp(effector) ??
    prepareClampJointToSkeletonOf(
      effector,
      source.skeleton,
    );
  const project: IAutoMoviePrepareJointRotationProjection.IProjector =
    rig?.effectorProjection() ??
    AutoMovieEngineMotionJointProjection.prepare({
      domain: {
        bone: effector,
        constraint: readJointRomConstraint(
          effector,
          effectorRecord?.constraint ?? null,
        ),
      },
      basis: effectorBasis,
      frame: effectorFrame,
      clamp: clampEffector,
    });
  const restInverse: IAutoMovieQuaternion =
    rig?.effectorRestInverse() ?? AutoMovieEngineQuaternion.inverse(rest);
  const preparedEffector: AutoMovieEngineMotionDistalTwist.IPrepared =
    rig?.distalTwist() ??
    AutoMovieEngineMotionDistalTwist.prepare({
      effectorRest: rest,
      effectorBasis,
      effectorFrame,
    });

  // Reuse rig-only decompositions and distal-twist projectors across frames
  // sharing one prepared chain rig (pinocchio model/data split).
  const cacheKey: object | undefined = rig?.clamp;
  let cached: IHingedRotationErrorRigCache | undefined =
    cacheKey === undefined ? undefined : ROTATION_ERROR_RIG_CACHE.get(cacheKey);
  if (
    cached === undefined ||
    cached.lowerBone !== lowerBone ||
    cached.effector !== effector ||
    cached.lowerBasis !== lowerBasis ||
    cached.lowerFrame !== lowerFrame ||
    cached.lowerConstraint !== prepared.lowerDomain.constraint ||
    cached.effectorBasis !== effectorBasis ||
    cached.effectorFrame !== effectorFrame ||
    cached.effectorRest.x !== rest.x ||
    cached.effectorRest.y !== rest.y ||
    cached.effectorRest.z !== rest.z ||
    cached.effectorRest.w !== rest.w ||
    cached.restInverse !== restInverse ||
    cached.skeleton !== source.skeleton ||
    cached.clampLower !== clampLower ||
    cached.clampEffector !== clampEffector ||
    cached.project !== project ||
    cached.preparedEffector !== preparedEffector
  ) {
    const decomposeLower: (
      q: IAutoMovieQuaternion,
    ) => IAutoMovieResolvedJointAngles =
      AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
        lowerBasis,
        lowerFrame,
        prepared.lowerDomain,
      );
    const composeLower: AutoMovieEngineKinematicsJointRotation.IComposer =
      rig?.composer(lowerBone, lowerFrame) ??
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        lowerBasis,
        lowerFrame,
      );
    const untwisted: number | null =
      prepareToClinicalAngle(lowerFrame?.twist)(0);
    const twist:
      | ((
          request: AutoMovieEngineMotionDistalTwist.IRequest,
        ) => AutoMovieEngineMotionDistalTwist.IResult)
      | null =
      lowerBasis.twistPlacement === "distal"
        ? AutoMovieEngineMotionDistalTwist.prepareWithProjection({
            lower: lowerBone,
            effector,
            lowerBasis,
            lowerFrame,
            effectorRest: rest,
            effectorRestInverse: restInverse,
            effectorBasis,
            effectorFrame,
            skeleton: source.skeleton,
            clamps: { lower: clampLower, effector: clampEffector },
            projectEffector: project,
            projectEffectorWithQuaternion: project.withQuaternion,
            composeLower,
            preparedEffector,
          })
        : null;
    cached = {
      lowerBone,
      effector,
      lowerBasis,
      lowerFrame,
      lowerConstraint: prepared.lowerDomain.constraint,
      effectorBasis,
      effectorFrame,
      effectorRest: rest,
      restInverse,
      skeleton: source.skeleton,
      clampLower,
      clampEffector,
      project,
      preparedEffector,
      decomposeLower,
      composeLower,
      untwisted,
      twist,
    };
    if (cacheKey !== undefined) ROTATION_ERROR_RIG_CACHE.set(cacheKey, cached);
  }
  const {
    decomposeLower,
    composeLower,
    untwisted,
    twist,
  }: IHingedRotationErrorRigCache = cached;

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
