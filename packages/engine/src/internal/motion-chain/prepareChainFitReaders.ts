import type {
  IAutoMovieChainBone,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import { prepareBoneMap } from "../motion-retargeting/prepareBoneMap";
import { prepareResolvePreparedChainFrames } from "./prepareResolvePreparedChainFrames";
import type { IWorkspace as IPrepareChainFitWorkspace } from "./prepare-chain-fit/IWorkspace";

/**
 * Complete a prepared chain with what every target of it shares: the placer of
 * its prescribed swivels and the effector frame readers of its fitted poses.
 * The placements of one workspace share its source and differ only in target
 * and prescription, so one placer serves them all, each placement the same to
 * the bit as one prepared alone; the placer reads no target of its source. The
 * readers use the chain's prepared frames, or FK where the chain has none.
 */
export function prepareChainFitReaders(
  chain: IPrepareChainFitWorkspace,
  poseResolution?: IAutoMovieSkeletonPoseResolution.IRig,
): AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace {
  return {
    chain,
    placer: AutoMovieEngineMotionKinematics.prepareHingedChainAt(
      { ...chain.props, target: { x: 0, y: 0, z: 0 } },
      chain,
    ),
    ...prepareFrames(chain, poseResolution),
  };
}

/**
 * The effector frame readers of a chain's fitted poses.
 */
function prepareFrames(
  { props, prepared, rig }: IPrepareChainFitWorkspace,
  poseResolution: IAutoMovieSkeletonPoseResolution.IRig | undefined,
): Pick<
  AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace,
  "effector" | "rotation"
> {
  if (prepared !== null) {
    const { frames, rotation } = prepareResolvePreparedChainFrames({
      prepared,
      jointAxes: props.jointAxes,
      restFrames: props.restFrames,
      rig,
    });
    return {
      effector: (pose: IAutoMoviePose): IAutoMovieChainBone =>
        frames(pose.joints).effector,
      rotation: (pose: IAutoMoviePose): IAutoMovieQuaternion =>
        rotation(pose.joints),
    };
  }
  const index: number = AutoMovieEngineBoneIndex[props.chain.effector];
  const resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
    prepareBoneMap(
      props.skeleton,
      props.topology,
      props.jointAxes,
      props.restFrames,
    );
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand | undefined =
    poseResolution?.prepareBones([props.chain.effector]);
  const effector: (pose: IAutoMoviePose) => IAutoMovieChainBone =
    demand === undefined
      ? (pose: IAutoMoviePose): IAutoMovieChainBone => resolve(pose)[index]!
      : (pose: IAutoMoviePose): IAutoMovieChainBone =>
          demand.map(pose)[index]!;
  return {
    effector,
    rotation: (pose: IAutoMoviePose): IAutoMovieQuaternion =>
      effector(pose).worldRotation,
  };
}
