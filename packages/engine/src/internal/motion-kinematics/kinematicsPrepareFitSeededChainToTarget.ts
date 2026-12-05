import type { IAutoMovieFitChainToTargetProps, IAutoMovieVector3, IAutoMovieSeededChainFit } from "@automovie/interface";
import { prepareChainFitWorkspace } from "../motion-chain/prepareChainFitWorkspace";
import { prepareSolveChainFit } from "../motion-chain/prepareSolveChainFit";

import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";

/**
 * Prepare fits of a chain that retain their seed, branch, swivel and planted
 * result.
 */
export function kinematicsPrepareFitSeededChainToTarget(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
): (target: IAutoMovieVector3) => IAutoMovieSeededChainFit {
  const solve: AutoMovieEngineMotionKinematics.ISolveSeededChainFit = prepareSolveChainFit(
    prepareChainFitWorkspace(source),
  );
  return (target: IAutoMovieVector3): IAutoMovieSeededChainFit =>
    solve(target);
}
