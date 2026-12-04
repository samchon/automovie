import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieChainBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionChainTwist } from "../AutoMovieEngineMotionChainTwist";
import { AutoMovieEngineMotionJointProjection } from "../AutoMovieEngineMotionJointProjection";
import type { AutoMovieEngineMotionKinematics } from "../AutoMovieEngineMotionKinematics";
import { prepareBoneMap } from "../../internal/motion-retargeting/prepareBoneMap";
import { prepareResolvePreparedChainFrames } from "./prepareResolvePreparedChainFrames";
import { resolveChainEffectorBaseRotation } from "./resolveChainEffectorBaseRotation";

/*
 * A reader that turns a fitted effector toward a requested model-frame rotation
 * within its actual clinical domain. A distal mid bone takes its twist first.
 * Removing the resulting lower rotation and the fixed lower-to-effector frame
 * leaves the articulation projected by prepareJointRotationProjection: a finite
 * analytic candidate list for a plain box with zero, one or two mobile axes,
 * and the existing bounded refinement for other domains.
 *
 * The fixed frame includes unchanged intermediate bones and the effector's rest
 * rotation. Prepared callers reuse that frame and chain-only FK. Standalone
 * callers retain full authored FK admission before deriving it; unsupported
 * chains retain the previous direct-rest fallback.
 * Parameter props: The fit request's source; without effectorRotation every pose
 * returns unchanged.
 * Parameter prepared: Preparation for the same root, ancestors, intermediate pose
 * and merged clinical mappings; only chain articulations may differ.
 * Parameter rig: Optional lazy rig of the same source workspace; basis, clamps,
 * local projection and fixed inverse remain valid only under unchanged
 * rig/frame dependencies.
 * Returns: A reader of the fitted pose with the effector oriented inside its
 * rig's limits, by the seed the fit continues and an immediate reader of the
 * final projected rotation and optional position, when the native rig admitted
 * the lower prefix.
 */
export function prepareOrientChainEffector(
  props: prepareOrientChainEffector.IOrientChainEffectorSource,
  prepared?: IAutoMoviePreparedChainPlant,
  rig?: AutoMovieEngineMotionKinematics.IHingedChainFitRig,
): prepareOrientChainEffector.IOrientChainEffector {
  const wanted: IAutoMovieQuaternion | undefined = props.effectorRotation;
  if (wanted === undefined)
    return (fitted: IAutoMoviePose): IAutoMoviePose => fitted;
  const bone: AutoMovieHumanoidBone = props.chain.effector;
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    prepared !== undefined && props.jointAxes !== undefined
      ? props.jointAxes
      : AutoMovieEngineKinematics.skeletonJointAxes(
          props.skeleton,
          props.jointAxes,
        );
  const split: (
    pose: IAutoMoviePose,
    rotation: IAutoMovieQuaternion,
    near?: IAutoMovieFitChainToTargetProps["near"],
  ) => AutoMovieEngineMotionChainTwist.IResult =
    AutoMovieEngineMotionChainTwist.prepareWithProjection(
      props,
      axes,
      prepared,
      rig,
    );
  const effectorBone: IAutoMovieBone | undefined =
    rig === undefined
      ? props.skeleton.bones.find(
          (candidate: IAutoMovieBone): boolean => candidate.bone === bone,
        )
      : rig.bone(bone);
  const frame: IAutoMovieRestFrame | undefined = props.restFrames?.[bone];
  const placed: (pose: IAutoMoviePose) => IPlaced =
    prepared === undefined
      ? preparePlaced(
          props,
          axes,
          effectorBone?.rest.rotation ?? AutoMovieEngineQuaternion.identity(),
        )
      : preparePreparedPlaced(props, axes, prepared, rig);
  const project: (rotation: IAutoMovieQuaternion) => IAutoMovieJointPose =
    rig?.effectorProjection() ??
    AutoMovieEngineMotionJointProjection.prepare({
      domain: {
        bone,
        constraint: AutoMovieEngineKinematics.getConstraint(
          bone,
          effectorBone?.constraint ?? null,
        ),
      },
      basis: AutoMovieEngineKinematics.normalizeJointAxes(
        axes[bone] ?? AutoMovieEngineDefaultJointAxes,
        "jointToQuaternion axes",
      ),
      frame,
      clamp: AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
        bone,
        props.skeleton,
      ),
    });
  const captured: ICaptured =
    prepared === undefined || rig === undefined
      ? (): void => {}
      : prepareCaptured(prepared, rig.composer(bone, frame));
  return (
    fitted: IAutoMoviePose,
    near?: IAutoMovieFitChainToTargetProps["near"],
    capture?: AutoMovieEngineMotionKinematics.IChainEffectorReading,
  ): IAutoMoviePose => {
    const { pose, projection: previous }: AutoMovieEngineMotionChainTwist.IResult =
      split(fitted, wanted, near);
    const { lower, restInverse }: IPlaced = placed(pose);
    const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        restInverse,
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(lower.worldRotation),
          wanted,
        ),
      ),
    );
    const effector: IAutoMovieJointPose =
      previous !== undefined &&
      Object.is(previous.local.x, local.x) &&
      Object.is(previous.local.y, local.y) &&
      Object.is(previous.local.z, local.z) &&
      Object.is(previous.local.w, local.w)
        ? previous.joint
        : project(local);
    if (capture !== undefined) captured(capture, lower, effector);
    return {
      ...pose,
      joints: [
        ...pose.joints.filter(
          (joint: IAutoMovieJointPose): boolean => joint.bone !== bone,
        ),
        effector,
      ],
    };
  };
}

export namespace prepareOrientChainEffector {
  /*
   * The fields of a fit request that its orientation reads.
   */
  export type IOrientChainEffectorSource = Pick<
    IAutoMovieFitChainToTargetProps,
    | "skeleton"
    | "chain"
    | "topology"
    | "jointAxes"
    | "restFrames"
    | "effectorRotation"
  >;

  /*
   * One chain's orientation.
   */
  export interface IOrientChainEffector {
    (
      fitted: IAutoMoviePose,
      near?: IAutoMovieFitChainToTargetProps["near"],
      capture?: AutoMovieEngineMotionKinematics.IChainEffectorReading,
    ): IAutoMoviePose;
  }
}

/*
 * A pose's mid bone and the inverse of the fixed frame between it and the
 * effector.
 */
interface IPlaced {
  lower: IAutoMovieChainBone;
  restInverse: IAutoMovieQuaternion;
}

/*
 * The mid bone of a prepared chain, whose fixed frame is prepared with it.
 */
function preparePreparedPlaced(
  props: prepareOrientChainEffector.IOrientChainEffectorSource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  prepared: IAutoMoviePreparedChainPlant,
  rig: AutoMovieEngineMotionKinematics.IHingedChainFitRig | undefined,
): (pose: IAutoMoviePose) => IPlaced {
  const { lower } = prepareResolvePreparedChainFrames({
    prepared,
    jointAxes: axes,
    restFrames: props.restFrames,
    ...(rig === undefined ? {} : { rig }),
  });
  const restInverse: IAutoMovieQuaternion =
    rig?.effectorRestInverse() ??
    AutoMovieEngineQuaternion.inverse(prepared.effectorBaseRotation);
  return (pose: IAutoMoviePose): IPlaced => ({
    lower: lower(pose.joints),
    restInverse,
  });
}

/*
 * The mid bone and the fixed frame of a chain without a preparation. Full FK
 * remains the standalone admission owner, in authored record order.
 */
function preparePlaced(
  props: prepareOrientChainEffector.IOrientChainEffectorSource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  effectorRest: IAutoMovieQuaternion,
): (pose: IAutoMoviePose) => IPlaced {
  const lowerIndex: number = AutoMovieEngineBoneIndex[props.chain.lower];
  const effectorIndex: number = AutoMovieEngineBoneIndex[props.chain.effector];
  const resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
    prepareBoneMap(props.skeleton, props.topology, axes, props.restFrames);
  const fixedFrame: (
    pose: IAutoMoviePose,
    lower: IAutoMovieChainBone,
    end: IAutoMovieChainBone,
  ) => IAutoMovieQuaternion = resolveChainEffectorBaseRotation.prepareResolveChainEffectorBaseRotation(
    {
      ...props,
      jointAxes: axes,
    },
  );
  return (pose: IAutoMoviePose): IPlaced => {
    const resolved: IAutoMovieResolvedBones = resolve(pose);
    const lower: IAutoMovieChainBone = resolved[lowerIndex]!;
    const end: IAutoMovieResolvedBone | undefined = resolved[effectorIndex];
    return {
      lower,
      restInverse: AutoMovieEngineQuaternion.inverse(
        end !== undefined ? fixedFrame(pose, lower, end) : effectorRest,
      ),
    };
  };
}

/*
 * Hand an oriented effector's rotation and position to a capture.
 */
interface ICaptured {
  (
    capture: AutoMovieEngineMotionKinematics.IChainEffectorReading,
    lower: IAutoMovieChainBone,
    effector: IAutoMovieJointPose,
  ): void;
}

function prepareCaptured(
  prepared: IAutoMoviePreparedChainPlant,
  compose: AutoMovieEngineKinematicsJointRotation.IComposer,
): ICaptured {
  return (
    capture: AutoMovieEngineMotionKinematics.IChainEffectorReading,
    lower: IAutoMovieChainBone,
    effector: IAutoMovieJointPose,
  ): void =>
    capture(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          lower.worldRotation,
          prepared.effectorBaseRotation,
        ),
        compose(effector),
      ),
      () =>
        AutoMovieEngineVector3.add(
          lower.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            lower.worldRotation,
            prepared.effectorOffset,
          ),
        ),
    );
}
