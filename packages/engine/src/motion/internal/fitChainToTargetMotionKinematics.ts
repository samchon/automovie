import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareChainFitWorkspace } from "./prepareChainFitWorkspace";
import { solveChainFit } from "./solveChainFit";

/*
 * Fit a reachable two-bone chain to a model-frame target under the rig's
 * effective ROM, retaining authored non-chain joints: the pose of
 * solveChainFit, for a caller that continues no fit from it.
 */
export function fitChainToTargetMotionKinematics(
  input: IAutoMovieFitChainToTargetProps,
): IAutoMoviePose {
  const { target, ...source }: IAutoMovieFitChainToTargetProps = input;
  return solveChainFit(prepareChainFitWorkspace(source), target).pose;
}
