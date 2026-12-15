import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreMotionKinematics } from "../../motion/evaluation/AutoMovieCoreMotionKinematics";
import { prepareChainFitWorkspace } from "../motion-chain/prepareChainFitWorkspace";
import { prepareSolveChainFit } from "../motion-chain/prepareSolveChainFit";

/**
 * Prepare fits of a chain that retain their seed, branch, swivel and planted
 * result.
 */
export function kinematicsPrepareFitSeededChainToTarget(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
): (target: IAutoMovieVector3) => IAutoMovieSeededChainFit {
  const solve: AutoMovieCoreMotionKinematics.ISolveSeededChainFit = prepareSolveChainFit(
    prepareChainFitWorkspace(source),
  );
  return (target: IAutoMovieVector3): IAutoMovieSeededChainFit =>
    solve(target);
}
