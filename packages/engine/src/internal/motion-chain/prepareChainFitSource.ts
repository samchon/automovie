import type {

  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import { prepareChainFit } from "../../motion/internal/prepareChainFit";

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
  readAuthored?: AutoMovieEngineMotionKinematics.ISeededChainReadAuthored,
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
      poseResolution,
    ),
    readAuthored,
    poseResolution,
  };
}
