import type {
  IAutoMovieChainBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieSeededChainFit,
  IAutoMovieSolvedChainPlant,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionKinematics } from "../AutoMovieEngineMotionKinematics";
import { AutoMovieEngineMotionPlanting } from "../AutoMovieEngineMotionPlanting";
import { AutoMovieEnginePlantResidualEpsilon } from "../AutoMovieEnginePlantResidualEpsilon";
import type { prepareChainFit } from "./prepareChainFit";
import { resolvePreparedChainLower } from "./resolvePreparedChainLower";

/*
 * A reader that evaluates and admits the actual hinged candidate of a prepared two-bone fit.
 * This owns the same hinge gate, scoring, ROM clamp and post-clamp endpoint
 * check for ordinary cold search and explicit continuous-curve continuation. An
 * admitted result lies on the target's legal reachable shell within the
 * original residual bucket. It is not a global-score or orientation
 * certificate: final orientation and the curve's current goal checks remain
 * their owners'.
 * Parameter workspace: The prepared source, rig and fixed clinical data.
 * Returns: A reader of the scored candidate and its admitted bend result, by the
 * actual model-metre target and the workspace's unchanged goal and source
 * fields, including the chosen cold or near policy; null when no hinge candidate
 * applies; fitted is null if actual clamped FK misses its legal shell.
 */
export function prepareFitHingedChainBend(
  workspace: prepareChainFit.IWorkspace,
): (
  props: IAutoMovieFitChainToTargetProps,
) => prepareFitHingedChainBend.IFitHingedChainBendResult | null {
  const { prepared, props: source, rig }: prepareChainFit.IWorkspace =
    workspace;
  if (
    prepared === null ||
    prepared.lowerDomain.constraint === null ||
    prepared.lowerDomain.constraint.abduction !== null
  )
    return (): null => null;
  const axes: IAutoMovieJointAxes =
    source.jointAxes?.[source.chain.lower] ?? AutoMovieEngineDefaultJointAxes;
  const lowerOf: (
    upper: IAutoMovieJointPose,
    lower: IAutoMovieJointPose,
  ) => IAutoMovieChainBone = resolvePreparedChainLower.prepareResolvePreparedChainLower(
    {
      prepared,
      jointAxes: source.jointAxes,
      restFrames: source.restFrames,
      rig,
    },
  );
  const effectorOf: (lower: IAutoMovieChainBone) => IAutoMovieVector3 =
    AutoMovieEngineMotionPlanting.prepareResolvePreparedChainEffector(prepared);
  const candidateOf: ReturnType<
    typeof AutoMovieEngineMotionKinematics.prepareFitHingedChainCandidate
  > = AutoMovieEngineMotionKinematics.prepareFitHingedChainCandidate(
    source,
    prepared,
    axes,
    source.effectorRotation,
    rig,
  );
  return (
    props: IAutoMovieFitChainToTargetProps,
  ): prepareFitHingedChainBend.IFitHingedChainBendResult | null => {
    const candidate: IAutoMovieSolvedChainPlant | null = candidateOf(props);
    if (candidate === null) return null;
    const upper: IAutoMovieJointPose = workspace.clampUpper(candidate.upper);
    const lower: IAutoMovieJointPose = workspace.clampLower(candidate.lower);
    const residual: number = AutoMovieEngineVector3.distance(
      effectorOf(lowerOf(upper, lower)),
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
            ...(candidate.value === undefined
              ? {}
              : { value: candidate.value }),
          }
        : null,
    };
  };
}

export namespace prepareFitHingedChainBend {
  export interface IFitHingedChainBendResult {
    candidate: IAutoMovieSolvedChainPlant;
    fitted: IAutoMovieSeededChainFit | null;
  }
}
