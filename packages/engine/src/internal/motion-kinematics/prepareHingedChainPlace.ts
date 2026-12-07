import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHingedArmSwivel,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";
import type { ISource as IPrepareHingedChainSourceSource } from "../hinged-arm-fit/prepare-hinged-chain-source/ISource";
import type { IHingedChainPosed } from "./IHingedChainPosed";
import type { IPlaceHingedChain } from "./IPlaceHingedChain";
import type { IProximal } from "./IProximal";
import type { IProximalAngles } from "./IProximalAngles";
import { branchOf } from "./branchOf";

/**
 * Prepare a hinged two-bone chain posed at a prescribed swivel and bend branch,
 * with no search, score or continuation: the closed-form articulation a caller
 * that chooses its own swivel (an arm trajectory) evaluates.
 *
 * The request is the fit's own (`IFitChainToTargetProps`); its `near`'s swivel
 * and branch, `strain`, reference and bend hint are not read, since the swivel
 * is given, while the `near`'s twist, read from the caller's twist curve, is
 * placed by the final orientation (`IAutoMovieSwivelSeed.twist`) and never
 * solved. Its `obstruction` is read once, at the placed
 * mid and end joints, exactly as the hinged fit reads a candidate
 * (`prepareFitHingedChainCandidate`), so a caller can tell a placement that
 * passes through what the fit keeps clear of. The hinge angle of the chosen
 * branch comes from the span (the swivel geometry's branches, each stopped on
 * the legal shell when the target lies outside the hinge's range), the root is
 * aimed and turned by the swivel (its pose), both joints are decomposed through
 * the fit's own clinical domains and clamped by its ROM clamp, and a requested
 * effector rotation is laid by the fit's own final orientation
 * (`prepareOrientChainEffector`: the distal twist split and the end joint's
 * range projection), the tail of the hinged fit for one candidate.
 *
 * The same swivel's joint angles before the range of motion applies are
 * `IHingedChainPlacer.free`'s, read without placing the chain.
 * Parameter prepared: The prepared hinged source.
 * Parameter posedAt: Its swivel geometry.
 * Parameter proximal: Its root and mid joints' angles.
 * Returns: A reader of the request's `near` and `obstruction`, its prepared
 * target, the swivel, degrees, in the frame `IAutoMovieSwivelNear` and the fit's
 * seeds use, and the bend branch, 0 or 1, clamped to the branches the target
 * has: the posed chain, its seed, the shortfall from the target on the legal
 * shell, metres, whether the range of motion moved a joint off the swivel's
 * pose, and the obstruction's reading there.
 */
export function prepareHingedChainPlace(
  { workspace, prepared }: IPrepareHingedChainSourceSource,
  posedAt: IHingedChainPosed,
  proximal: IProximalAngles,
): IPlaceHingedChain {
  // Whether the range of motion moved a joint off the swivel's own pose, which
  // moves the end joint off the target.
  function moved(a: IAutoMovieJointPose, b: IAutoMovieJointPose): boolean {
    return (
      Math.abs((a.flexion ?? 0) - (b.flexion ?? 0)) > 1e-9 ||
      Math.abs((a.abduction ?? 0) - (b.abduction ?? 0)) > 1e-9 ||
      Math.abs((a.twist ?? 0) - (b.twist ?? 0)) > 1e-9
    );
  }
  return (
    {
      near,
      obstruction,
    }: Pick<IAutoMovieFitChainToTargetProps, "near" | "obstruction">,
    at: IPrepareHingedChainSourcePrepared,
    swivel: number,
    branch: number,
  ): AutoMovieEngineMotionKinematics.IHingedChainPlacement => {
    const index: number = branchOf(at, branch);
    const stop: IAutoMovieHingedArmSwivel.IStop = at.branches[index]!;
    const posed: AutoMovieEngineHingedArmSwivel.IPoseResult = posedAt(at).pose(
      stop.theta,
    )(swivel);
    const unclamped: IProximal = proximal(posed);
    const upper: IAutoMovieJointPose = workspace.clampUpper(unclamped.upper);
    const lower: IAutoMovieJointPose = workspace.clampLower(unclamped.lower);

    // The obstruction at the swivel's own mid and end joints in world space,
    // composed as the hinged fit composes a candidate's.
    let blocked: number = 0;
    if (obstruction !== undefined) {
      const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        prepared.upper.worldRotation,
        posed.upper,
      );
      const mid: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        prepared.upper.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(turned, prepared.lowerOffset),
      );
      const end: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        mid,
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.multiply(turned, prepared.lowerRotation),
            posed.lower,
          ),
          prepared.effectorOffset,
        ),
      );
      blocked = obstruction(mid, end);
    }
    return {
      pose: workspace.orient(workspace.pose(upper, lower), near),
      seed: { swivel, branch: index },
      shortfall: stop.shortfall,
      clamped: moved(unclamped.upper, upper) || moved(unclamped.lower, lower),
      blocked,
    };
  };
}
