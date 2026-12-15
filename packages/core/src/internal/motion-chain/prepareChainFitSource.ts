import type {

  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { AutoMovieCoreMotionKinematics } from "../../motion/evaluation/AutoMovieCoreMotionKinematics";
import { prepareChainFit } from "./prepareChainFit";

/**
 * Prepare one unchanged source for a synchronous search whose goals may change
 * bend, rotation, reference, obstruction, strain or near mode
 * (`bindChainFitOptions`). The rig is admitted and the source placed once,
 * here, so a refused source refuses before any binding. Keep every source
 * dependency, source joint and supplied authored reader unchanged until
 * release. The authored reader, operation reader and immutable rig have
 * `prepareChainFitWorkspace`'s admission and matching-source requirements.
 */
export function prepareChainFitSource(
  source: AutoMovieCoreMotionKinematics.ISeededChainFitSource,
  readAuthored?: AutoMovieCoreMotionKinematics.ISeededChainReadAuthored,
  poseResolution?: IAutoMovieSkeletonPoseResolution.IRig,
): AutoMovieCoreMotionKinematics.ISeededChainFitPreparedSource {
  const {
    skeleton,
    pose,
    chain,
    topology,
    jointAxes,
    restFrames,
  }: AutoMovieCoreMotionKinematics.ISeededChainFitSource = source;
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
