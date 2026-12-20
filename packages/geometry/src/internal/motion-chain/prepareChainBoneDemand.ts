import type {
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { prepareBoneMap } from "../motion-retargeting/prepareBoneMap";

/**
 * Prepare the frames a chain fit reads of a complete pose: the requested bones
 * and their ancestors, with ordered admission of the complete pose whether
 * the caller supplies a prepared rig or the original skeleton.
 *
 * @param props The rig and its merged clinical tables.
 * @param poseResolution The rig's immutable pose resolution, where held.
 * @param requested The bones read.
 * @returns The reader of a pose's frames by bone index.
 */
export function prepareChainBoneDemand(
  props: Pick<
    IAutoMovieFitChainToTargetProps,
    "skeleton" | "topology" | "jointAxes" | "restFrames"
  >,
  poseResolution: IAutoMovieSkeletonPoseResolution.IRig | undefined,
  requested: readonly AutoMovieHumanoidBone[],
): (pose: IAutoMoviePose) => IAutoMovieResolvedBones {
  if (poseResolution === undefined)
    return prepareBoneMap(
      props.skeleton,
      props.topology,
      props.jointAxes,
      props.restFrames,
      requested,
    );
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    poseResolution.prepareBones(requested);
  return (pose: IAutoMoviePose): IAutoMovieResolvedBones => demand.map(pose);
}
