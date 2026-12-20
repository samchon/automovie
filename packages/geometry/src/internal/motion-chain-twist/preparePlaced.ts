import type {
  AutoMovieHumanoidBone,
  IAutoMovieChainBone,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import type { AutoMovieGeometryMotionChainTwist } from "../../motion/chain/AutoMovieGeometryMotionChainTwist";
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../operations/AutoMovieGeometryKinematicsOperations";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { prepareResolveChainEffectorBaseRotation } from "../motion-chain/resolve-chain-effector-base-rotation/prepareResolveChainEffectorBaseRotation";
const prepareResolvePose = SharedKinematics.prepareResolvePose;
import type { IPlaced } from "./IPlaced";

/**
 * Read the mid bone and effector base of a standalone pose.
 *
 * [Ozz LocalToModelJob::Run](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/local_to_model_job.cc#L61)
 * composes placed parent and local transforms in this order.
 */
export function preparePlaced(
  props: AutoMovieGeometryMotionChainTwist.ISource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
): (pose: IAutoMoviePose) => IPlaced {
  const { chain, skeleton }: AutoMovieGeometryMotionChainTwist.ISource = props;
  const topology: IAutoMovieSkeletonTopology =
    props.topology ?? indexSkeletonTopology(skeleton);
  const demand: AutoMovieHumanoidBone[] = topology.reachableBones.filter(
    (bone: AutoMovieHumanoidBone): boolean =>
      bone === chain.lower || bone === chain.effector,
  );
  const lowerIndex: number = demand.indexOf(chain.lower);
  const effectorIndex: number = demand.indexOf(chain.effector);
  const resolve: (pose: IAutoMoviePose) => readonly IAutoMovieResolvedBone[] =
    prepareResolvePose(skeleton, axes, props.restFrames, topology, demand);
  const baseRotation: (
    pose: IAutoMoviePose,
    lower: IAutoMovieChainBone,
    end: IAutoMovieChainBone,
  ) => IAutoMovieQuaternion = prepareResolveChainEffectorBaseRotation({
    ...props,
    topology,
    jointAxes: axes,
  });
  return (pose: IAutoMoviePose): IPlaced => {
    const resolved: readonly IAutoMovieResolvedBone[] = resolve(pose);
    const lower: IAutoMovieResolvedBone = resolved[lowerIndex]!;
    const effector: IAutoMovieResolvedBone | undefined = resolved[effectorIndex];
    return {
      world: lower,
      ...(effector === undefined
        ? {}
        : { effectorBaseRotation: baseRotation(pose, lower, effector) }),
    };
  };
}
