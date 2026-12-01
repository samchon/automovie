import type {
  IAutoMovieChainBone,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
  IAutoMovieQuaternion,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { AutoMovieEngineMotionKinematics } from "../AutoMovieEngineMotionKinematics";
import {
  fitHingedChainAtMotionKinematics,
} from "./fitHingedChainAtMotionKinematics";
import type { prepareChainFit } from "./prepareChainFit";
import { resolveBoneMap } from "./resolveBoneMap";
import { resolvePreparedChainFrames } from "./resolvePreparedChainFrames";

/*
 * Complete a prepared chain with what every target of it shares: the placer of
 * its prescribed swivels and the effector frame readers of its fitted poses.
 * The placements of one workspace share its source and differ only in target
 * and prescription, so one placer serves them all, each placement the same to
 * the bit as one prepared alone; the placer reads no target of its source. The
 * readers use the chain's prepared frames, or FK where the chain has none.
 */
export function prepareChainFitReaders(
  chain: prepareChainFit.IWorkspace,
  resolution: IAutoMoviePoseResolution,
  poseResolution?: IAutoMovieSkeletonPoseResolution.IRig,
): AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace {
  return {
    chain,
    placer: fitHingedChainAtMotionKinematics.prepare({
      ...chain.props,
      target: { x: 0, y: 0, z: 0 },
    }),
    effector: (pose: IAutoMoviePose): IAutoMovieChainBone =>
      chain.prepared !== null
        ? resolvePreparedChainFrames({
            prepared: chain.prepared,
            joints: pose.joints,
            jointAxes: chain.props.jointAxes,
            restFrames: chain.props.restFrames,
            rig: chain.rig,
          }).effector
        : poseResolution === undefined
          ? resolveBoneMap(
              chain.props.skeleton,
              pose,
              chain.props.topology,
              chain.props.jointAxes,
              chain.props.restFrames,
              resolution,
            ).get(chain.props.chain.effector)!
          : poseResolution.resolve(
              pose,
              resolution,
              new Set([chain.props.chain.effector]),
            )[0]!,
    rotation: (pose: IAutoMoviePose): IAutoMovieQuaternion =>
      chain.prepared === null
        ? poseResolution === undefined
          ? resolveBoneMap(
              chain.props.skeleton,
              pose,
              chain.props.topology,
              chain.props.jointAxes,
              chain.props.restFrames,
              resolution,
            ).get(chain.props.chain.effector)!.worldRotation
          : poseResolution.resolve(
              pose,
              resolution,
              new Set([chain.props.chain.effector]),
            )[0]!.worldRotation
        : resolvePreparedChainFrames.rotation({
            prepared: chain.prepared,
            joints: pose.joints,
            jointAxes: chain.props.jointAxes,
            restFrames: chain.props.restFrames,
            rig: chain.rig,
          }),
  };
}
