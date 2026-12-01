import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineMotionKinematics } from "../AutoMovieEngineMotionKinematics";
import type { IAutoMovieEngineChainContinuationObserver } from "../IAutoMovieEngineChainContinuationObserver";
import { continueHingedOrientation } from "./continueHingedOrientation";
import { fitChainBend } from "./fitChainBend";
import {
  type IFitHingedChainBendResult,
  fitHingedChainBend,
} from "./fitHingedChainBend";
import { orientChainBend } from "./orientChainBend";
import type { prepareChainFit } from "./prepareChainFit";

/*
 * Solve one target of a deterministic constrained-curve owner. After original
 * source admission it tests the native two-axis orientation roots before the
 * existing near hinge. Actual clamp/FK/ROM/pole/rotation admission precedes
 * return; unsupported or failed roots keep near refinement and its original
 * cold fallback. Its owner must independently validate final orientation, pole
 * side, ROM, contact and branch continuity; a local basin is not the cold
 * global-score certificate.
 */
export function solveChainContinuation(
  workspace: AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace,
  target: IAutoMovieVector3,
  near: IAutoMovieSwivelNear,
  observe?: IAutoMovieEngineChainContinuationObserver,
): IAutoMovieSeededChainFit {
  const chain: prepareChainFit.IWorkspace = workspace.chain;
  const props: IAutoMovieFitChainToTargetProps = {
    ...chain.props,
    target,
    near,
  };
  if (near.branch >= 0 && near.branch <= 1 && near.tolerance > 0) {
    // A new curve policy may omit an unused pole candidate, but it cannot
    // bypass the original source's joint/root admission. An explicit fixed rig
    // need not materialize unused authored frames.
    chain.admitSource();
    const oriented: IAutoMovieSeededChainFit | null = continueHingedOrientation(
      props,
      chain,
      near,
      observe,
    );
    if (oriented !== null) return oriented;
    observe?.("nearAttempt");
    const candidate: IFitHingedChainBendResult | null = fitHingedChainBend(
      props,
      chain,
    );
    if (candidate !== null && candidate.fitted !== null)
      return orientChainBend(chain, props, candidate.fitted);
  }
  const cold: IAutoMovieFitChainToTargetProps = { ...props, near: undefined };
  observe?.("coldAttempt");
  return orientChainBend(chain, cold, fitChainBend(cold, chain));
}
