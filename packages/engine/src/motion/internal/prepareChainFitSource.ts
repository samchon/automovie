import type {
  AutoMovieHumanoidBone,
  IAutoMoviePoseResolution,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieEngineMotionKinematics } from "../AutoMovieEngineMotionKinematics";
import { prepareChainFit } from "./prepareChainFit";

/*
 * Prepare one unchanged source for a synchronous search whose goals may change
 * bend, rotation, reference, obstruction, strain or near mode
 * (`bindChainFitOptions`). The rig is admitted and the source placed once,
 * here, so a refused source refuses before any binding. Keep every source
 * dependency, source joint and supplied authored reader unchanged until
 * release. The authored reader, operation reader and immutable rig have
 * `prepareChainFitWorkspace`'s admission and matching-source requirements.
 */
export function prepareChainFitSource(
  source: AutoMovieEngineMotionKinematics.ISeededChainFitSource,
  readAuthored?: () => ReadonlyMap<
    AutoMovieHumanoidBone,
    IAutoMovieResolvedBone
  >,
  resolution: IAutoMoviePoseResolution = AutoMovieEngineKinematics.preparePoseResolution(),
  poseResolution?: IAutoMovieSkeletonPoseResolution.IRig,
): AutoMovieEngineMotionKinematics.ISeededChainFitPreparedSource {
  const {
    skeleton,
    pose,
    chain,
    topology,
    jointAxes,
    restFrames,
  }: AutoMovieEngineMotionKinematics.ISeededChainFitSource = source;
  return {
    chain: prepareChainFit(
      { skeleton, pose, chain, topology, jointAxes, restFrames },
      readAuthored,
      resolution,
      poseResolution,
    ),
    readAuthored,
    resolution,
    poseResolution,
  };
}
