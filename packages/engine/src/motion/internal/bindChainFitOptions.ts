import type { AutoMovieEngineMotionKinematics } from "../AutoMovieEngineMotionKinematics";
import { prepareChainFit } from "./prepareChainFit";
import { prepareChainFitReaders } from "./prepareChainFitReaders";

/*
 * Prepare one set of goal options over a prepared source. A binding owns its
 * reference/weight admission, continuity, cold/near and callback scope, and
 * shares the source geometry, merged axes, admitted bases, clamps and projector
 * coefficients, source FK and joint maps and original non-bend prefix. Keep the
 * options unchanged until the workspace is released; a later binding never
 * replaces an earlier workspace's source or goal fields.
 */
export function bindChainFitOptions(
  source: AutoMovieEngineMotionKinematics.ISeededChainFitPreparedSource,
  options: AutoMovieEngineMotionKinematics.ISeededChainFitOptions,
): AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace {
  return prepareChainFitReaders(
    prepareChainFit(
      {
        ...source.chain.props,
        bend: options.bend,
        effectorRotation: options.effectorRotation,
        referencePose: options.referencePose,
        referenceWeight: options.referenceWeight,
        obstruction: options.obstruction,
        strain: options.strain,
        near: options.near,
      },
      source.readAuthored,
      source.resolution,
      source.poseResolution,
      source.chain,
    ),
    source.resolution,
    source.poseResolution,
  );
}
