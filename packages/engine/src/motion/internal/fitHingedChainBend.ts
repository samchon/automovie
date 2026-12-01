import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieSeededChainFit,
  IAutoMovieSolvedChainPlant,
} from "@automovie/interface";

import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionKinematics } from "../AutoMovieEngineMotionKinematics";
import { AutoMovieEnginePlantResidualEpsilon } from "../AutoMovieEnginePlantResidualEpsilon";
import type { prepareChainFit } from "./prepareChainFit";
import { AutoMovieEngineMotionPlanting } from "../AutoMovieEngineMotionPlanting";

/*
 * Evaluate and admit the actual hinged candidate of a prepared two-bone fit.
 * This owns the same hinge gate, scoring, ROM clamp and post-clamp endpoint
 * check for ordinary cold search and explicit continuous-curve continuation. An
 * admitted result lies on the target's legal reachable shell within the
 * original residual bucket. It is not a global-score or orientation
 * certificate: final orientation and the curve's current goal checks remain
 * their owners'.
 * Parameter props: Actual model-metre target and unchanged workspace goal/source
 * fields, including the chosen cold or near policy.
 * Parameter workspace: Matching prepared source, rig and fixed clinical data.
 * Returns: The scored candidate and its admitted bend result, or null when no
 * hinge candidate applies; fitted is null if actual clamped FK misses its
 * legal shell.
 */
export function fitHingedChainBend(
  props: IAutoMovieFitChainToTargetProps,
  workspace: prepareChainFit.IWorkspace,
): IFitHingedChainBendResult | null {
  const prepared: prepareChainFit.IWorkspace["prepared"] = workspace.prepared;
  if (
    prepared === null ||
    prepared.lowerDomain.constraint === null ||
    prepared.lowerDomain.constraint.abduction !== null
  )
    return null;
  const axes: IAutoMovieJointAxes =
    props.jointAxes?.[props.chain.lower] ?? AutoMovieEngineDefaultJointAxes;
  const candidate: IAutoMovieSolvedChainPlant | null =
    AutoMovieEngineMotionKinematics.fitHingedChainCandidate(
      props,
      prepared,
      axes,
      props.effectorRotation,
      workspace.rig,
    );
  if (candidate === null) return null;
  const upper: IAutoMovieJointPose = workspace.clamp(candidate.upper);
  const lower: IAutoMovieJointPose = workspace.clamp(candidate.lower);
  const residual: number = AutoMovieEngineVector3.distance(
    AutoMovieEngineMotionPlanting.resolvePreparedChainEffector({
      prepared,
      upper,
      lower,
      jointAxes: props.jointAxes,
      restFrames: props.restFrames,
      rig: workspace.rig,
    }),
    props.target,
  );
  const admitted: boolean =
    Math.floor(
      Math.abs(residual - (candidate.shortfall ?? 0)) /
        AutoMovieEnginePlantResidualEpsilon,
    ) === 0;
  return {
    candidate,
    fitted: admitted
      ? {
          pose: workspace.pose(upper, lower),
          seed: candidate.seed ?? null,
          ...(candidate.value === undefined ? {} : { value: candidate.value }),
        }
      : null,
  };
}

export interface IFitHingedChainBendResult {
  candidate: IAutoMovieSolvedChainPlant;
  fitted: IAutoMovieSeededChainFit | null;
}
