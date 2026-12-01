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
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineMotionJointProjection } from "../AutoMovieEngineMotionJointProjection";
import { AutoMovieEngineMotionChainTwist } from "../AutoMovieEngineMotionChainTwist";
import { resolveBoneMap } from "./resolveBoneMap";
import { resolveChainEffectorBaseRotation } from "./resolveChainEffectorBaseRotation";
import { resolvePreparedChainFrames } from "./resolvePreparedChainFrames";
import type { AutoMovieEngineMotionKinematics } from "../AutoMovieEngineMotionKinematics";

/*
 * Turn a fitted effector toward a requested model-frame rotation within its
 * actual clinical domain. A distal mid bone takes its twist share first.
 * Removing the resulting lower rotation and the fixed lower-to-effector frame
 * leaves the articulation projected by prepareJointRotationProjection: a finite
 * analytic candidate list for a plain box with zero, one or two mobile axes,
 * and the existing bounded refinement for other domains.
 *
 * The fixed frame includes unchanged intermediate bones and the effector's rest
 * rotation. Prepared callers reuse that frame and chain-only FK. Standalone
 * callers retain full authored FK admission before deriving it; unsupported
 * chains retain the previous direct-rest fallback.
 * Parameter props: The fit request; without effectorRotation the pose returns
 * unchanged.
 * Parameter fitted: The fitted pose.
 * Parameter prepared: Preparation for the same root, ancestors, intermediate pose
 * and merged clinical mappings; only chain articulations may differ.
 * Parameter rig: Optional lazy rig of the same source workspace; basis, clamps,
 * local projection and fixed inverse remain valid only under unchanged
 * rig/frame dependencies.
 * Parameter capture: Immediate reader of the final projected rotation and optional
 * position, when the native rig admitted the lower prefix.
 * Returns: The pose with the effector oriented inside its rig's limits.
 */
export function orientChainEffector(
  props: IAutoMovieFitChainToTargetProps,
  fitted: IAutoMoviePose,
  prepared?: IAutoMoviePreparedChainPlant,
  rig?: AutoMovieEngineMotionKinematics.IHingedChainFitRig,
  capture?: AutoMovieEngineMotionKinematics.IChainEffectorReading,
): IAutoMoviePose {
  if (props.effectorRotation === undefined) return fitted;
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    prepared !== undefined && props.jointAxes !== undefined
      ? props.jointAxes
      : AutoMovieEngineKinematics.skeletonJointAxes(
          props.skeleton,
          props.jointAxes,
        );
  const split: AutoMovieEngineMotionChainTwist.IResult =
    AutoMovieEngineMotionChainTwist.withProjection(
      props,
      axes,
      fitted,
      props.effectorRotation,
      prepared,
      rig,
    );
  const pose: IAutoMoviePose = split.pose;

  // Full FK remains the standalone admission owner, in authored record order.
  const resolved: IAutoMovieResolvedBones | undefined =
    prepared === undefined
      ? resolveBoneMap(
          props.skeleton,
          pose,
          props.topology,
          axes,
          props.restFrames,
        )
      : undefined;
  const lower: IAutoMovieChainBone =
    prepared === undefined
      ? resolved![AutoMovieEngineBoneIndex[props.chain.lower]]!
      : resolvePreparedChainFrames.lower({
          prepared,
          joints: pose.joints,
          jointAxes: axes,
          restFrames: props.restFrames,
          ...(rig === undefined ? {} : { rig }),
        });
  const effectorBone: IAutoMovieBone | undefined =
    rig === undefined
      ? props.skeleton.bones.find(
          (bone: IAutoMovieBone): boolean => bone.bone === props.chain.effector,
        )
      : rig.bone(props.chain.effector);
  const end: IAutoMovieResolvedBone | undefined =
    resolved?.[AutoMovieEngineBoneIndex[props.chain.effector]];
  const rest: IAutoMovieQuaternion =
    prepared?.effectorBaseRotation ??
    (end !== undefined
      ? resolveChainEffectorBaseRotation(
          { ...props, pose, jointAxes: axes },
          lower,
          end,
        )
      : (effectorBone?.rest.rotation ?? AutoMovieEngineQuaternion.identity()));
  const restInverse: IAutoMovieQuaternion =
    (prepared === undefined ? undefined : rig?.effectorRestInverse()) ??
    AutoMovieEngineQuaternion.inverse(rest);
  const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      restInverse,
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(lower.worldRotation),
        props.effectorRotation,
      ),
    ),
  );
  const basis: IAutoMovieJointAxes =
    rig?.basis(props.chain.effector, "jointToQuaternion axes") ??
    AutoMovieEngineKinematics.normalizeJointAxes(
      axes[props.chain.effector] ?? AutoMovieEngineDefaultJointAxes,
      "jointToQuaternion axes",
    );
  const project: (rotation: IAutoMovieQuaternion) => IAutoMovieJointPose =
    rig?.effectorProjection() ??
    AutoMovieEngineMotionJointProjection.prepare({
      domain: {
        bone: props.chain.effector,
        constraint: AutoMovieEngineKinematics.getConstraint(
          props.chain.effector,
          effectorBone?.constraint ?? null,
        ),
      },
      basis,
      frame: props.restFrames?.[props.chain.effector],
      clamp: AutoMovieEngineKinematics.clampJointToSkeletonOf(
        props.chain.effector,
        props.skeleton,
      ),
    });
  const previous: AutoMovieEngineMotionChainTwist.IResult["projection"] =
    split.projection;
  const effector: IAutoMovieJointPose =
    previous !== undefined &&
    Object.is(previous.local.x, local.x) &&
    Object.is(previous.local.y, local.y) &&
    Object.is(previous.local.z, local.z) &&
    Object.is(previous.local.w, local.w)
      ? previous.joint
      : project(local);
  if (capture !== undefined && prepared !== undefined && rig !== undefined) {
    const articulation: IAutoMovieQuaternion = rig.composer(
      effector.bone,
      props.restFrames?.[effector.bone],
    )(effector);
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(
        lower.worldRotation,
        prepared.effectorBaseRotation,
      ),
      articulation,
    );
    capture(rotation, () =>
      AutoMovieEngineVector3.add(
        lower.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          lower.worldRotation,
          prepared.effectorOffset,
        ),
      ),
    );
  }
  return {
    ...pose,
    joints: [
      ...pose.joints.filter(
        (joint: IAutoMovieJointPose): boolean =>
          joint.bone !== props.chain.effector,
      ),
      effector,
    ],
  };
}
