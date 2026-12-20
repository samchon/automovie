import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import { prepareChainFitWorkspace } from "../motion-chain/prepareChainFitWorkspace";
import { prepareSolveChainFit } from "../motion-chain/prepareSolveChainFit";

/**
 * Prepare fits of a reachable two-bone chain to model-frame targets under the
 * rig's effective ROM, retaining authored non-chain joints: the pose of
 * prepareSolveChainFit's answer, for a caller that continues no fit from it.
 */
export function kinematicsPrepareFitChainToTarget(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
): (target: IAutoMovieVector3) => IAutoMoviePose {
  const solve: AutoMovieGeometryMotionKinematics.ISolveSeededChainFit = prepareSolveChainFit(
    prepareChainFitWorkspace(source),
  );
  return (target: IAutoMovieVector3): IAutoMoviePose => solve(target).pose;
}
