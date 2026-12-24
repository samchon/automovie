import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieGeometryDefaultJointAxes } from "../../kinematics/joint/AutoMovieGeometryDefaultJointAxes";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryMotionChainTwist } from "../../motion/chain/AutoMovieGeometryMotionChainTwist";
import { AutoMovieGeometryMotionJointProjection } from "../../motion/chain/AutoMovieGeometryMotionJointProjection";
import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import { AutoMovieGeometryJointRomOperations as SharedJointRom } from "../../operations/AutoMovieGeometryJointRomOperations";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { prepareClampJointToSkeletonOf } from "../joint-rom/prepareClampJointToSkeletonOf";
const readJointRomConstraint = SharedJointRom.readJointRomConstraint;

import type { ICaptured } from "./prepare-orient-chain-effector/ICaptured";
import type { IOrientChainEffector as IPrepareOrientChainEffectorOrientChainEffector } from "./prepare-orient-chain-effector/IOrientChainEffector";
import type { IOrientChainEffectorSource as IPrepareOrientChainEffectorOrientChainEffectorSource } from "./prepare-orient-chain-effector/IOrientChainEffectorSource";
import type { IOrientPlaced } from "./prepare-orient-chain-effector/IOrientPlaced";
import { prepareCaptured } from "./prepare-orient-chain-effector/prepareCaptured";
import { prepareOrientPlaced } from "./prepare-orient-chain-effector/prepareOrientPlaced";
import { prepareOrientPreparedPlaced } from "./prepare-orient-chain-effector/prepareOrientPreparedPlaced";

const normalizeClinicalJointAxes = AutoMovieGeometryKinematicsOperations.normalizeClinicalJointAxes;
const skeletonJointAxes = AutoMovieGeometryKinematicsOperations.skeletonJointAxes;

/**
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
  props: IPrepareOrientChainEffectorOrientChainEffectorSource,
  prepared?: IAutoMoviePreparedChainPlant,
  rig?: AutoMovieGeometryMotionKinematics.IHingedChainFitRig,
): IPrepareOrientChainEffectorOrientChainEffector {
  const wanted: IAutoMovieQuaternion | undefined = props.effectorRotation;
  if (wanted === undefined)
    return (fitted: IAutoMoviePose): IAutoMoviePose => fitted;
  const bone: AutoMovieHumanoidBone = props.chain.effector;
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    prepared !== undefined && props.jointAxes !== undefined
      ? props.jointAxes
      : skeletonJointAxes(props.skeleton, props.jointAxes);
  const split: (
    pose: IAutoMoviePose,
    rotation: IAutoMovieQuaternion,
    near?: IAutoMovieFitChainToTargetProps["near"],
  ) => AutoMovieGeometryMotionChainTwist.IResult =
    AutoMovieGeometryMotionChainTwist.prepareWithProjection(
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
  const placed: (pose: IAutoMoviePose) => IOrientPlaced =
    prepared === undefined
      ? prepareOrientPlaced(
          props,
          axes,
          effectorBone?.rest.rotation ?? AutoMovieGeometryQuaternion.identity(),
        )
      : prepareOrientPreparedPlaced(props, axes, prepared, rig);
  const project: (rotation: IAutoMovieQuaternion) => IAutoMovieJointPose =
    rig?.effectorProjection() ??
    AutoMovieGeometryMotionJointProjection.prepare({
      domain: {
        bone,
        constraint: readJointRomConstraint(
          bone,
          effectorBone?.constraint ?? null,
        ),
      },
      basis: normalizeClinicalJointAxes(
        axes[bone] ?? AutoMovieGeometryDefaultJointAxes,
        "jointToQuaternion axes",
      ),
      frame,
      clamp: prepareClampJointToSkeletonOf(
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
    capture?: AutoMovieGeometryMotionKinematics.IChainEffectorReading,
  ): IAutoMoviePose => {
    const { pose, projection: previous }: AutoMovieGeometryMotionChainTwist.IResult =
      split(fitted, wanted, near);
    const { lower, restInverse }: IOrientPlaced = placed(pose);
    const local: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(
        restInverse,
        AutoMovieGeometryQuaternion.multiply(
          AutoMovieGeometryQuaternion.inverse(lower.worldRotation),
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
