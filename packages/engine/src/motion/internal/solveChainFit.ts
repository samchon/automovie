import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineMotionKinematics } from "../AutoMovieEngineMotionKinematics";
import { fitChainBend } from "./fitChainBend";
import { orientChainBend } from "./orientChainBend";
import type { prepareChainFit } from "./prepareChainFit";
import { seedChainTwist } from "./seedChainTwist";

/*
 * Fit a reachable two-bone chain to a model-frame target under the rig's
 * effective ROM, retaining authored non-chain joints. A deterministic finite
 * bend-plane search scores clamped FK and keeps the source bend-stage pose
 * unless its 1e-7-metre residual bucket improves or equal-bucket continuity
 * improves toward an explicit prior pose; it is a bounded search, not a
 * global-optimum guarantee.
 *
 * For a hinged mid joint (an elbow or a knee, whose abduction is immobile) the
 * swivel parameterisation of Tolani, Goswami and Badler (2000) comes first and
 * wins whenever it reaches: the hinge angle follows from the span and the
 * swivel about the root-to-target axis is swept for the least range-of-motion
 * overshoot and then the least continuous cost of effector-rotation error,
 * swing from the hint's side and turn from the `referencePose`
 * (`fitHingedChainCandidate`), because a free-swing candidate turns the hinge
 * about the plane normal and the clamp of its abduction moves the effector.
 * Otherwise, and for other chains, the bend hint's plane and then the 32-plane
 * sweep follow, the first exact one winning. When nothing reaches, the least
 * clamped residual is returned, so an unreachable target leaves the effector on
 * the reachable shell, not a pretended reach.
 *
 * A hinged chain's answer comes with its seed, the branch and swivel its
 * candidate was chosen at and the mid bone's twist it chose, which a fit of a
 * nearby target continues from (`near`, `IAutoMovieSwivelNear`): that fit
 * refines the seed alone instead of sweeping, and keeps the twist's basin
 * (`solveDistalTwist`'s `reference`). The seed is null when another candidate
 * is the answer.
 *
 * With `effectorRotation`, a mid bone that declares a distal twist (a forearm)
 * first takes the twist share of the requested rotation about its own length
 * (swing-twist decomposition), clamped to its range, and the effector the
 * remaining swing, so pronation and supination are the forearm's and the wrist
 * keeps its place.
 *
 * Failed bend preparation or analytic admission keeps the source pose at that
 * stage. A requested rotation still runs the orientation pass and may change
 * the lower twist and effector articulation.
 */
export function solveChainFit(
  workspace: AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace,
  target: IAutoMovieVector3,
  near?: IAutoMovieSwivelNear,
  incumbent?: IAutoMovieSwivelSeed,
  capture?: AutoMovieEngineMotionKinematics.IChainEffectorReading,
): IAutoMovieSeededChainFit {
  const chain: prepareChainFit.IWorkspace = workspace.chain;

  // A prescribed seed, this call's or else the workspace's own, is placed in
  // closed form at every target (a contact's re-aims included): the trajectory
  // chose the swivel, so nothing is searched or refined. This call's wins, so a
  // re-aim pass keeps the swivel its first pass settled on, even where that
  // pass had to refine away from the workspace's.
  const prescribed: IAutoMovieSwivelNear | undefined =
    near?.prescribed === true
      ? near
      : chain.props.near?.prescribed === true
        ? chain.props.near
        : undefined;
  if (prescribed !== undefined) {
    // The placement's orientation continues the prescribed seed's twist.
    const placed: AutoMovieEngineMotionKinematics.IHingedChainPlacement | null =
      workspace.placer.place(
        { ...chain.props, target, near: prescribed },
        prescribed.swivel,
        prescribed.branch,
      );
    // The closed form stands only where it reaches the target within the range
    // of motion and keeps clear of the request's obstruction, the one probe
    // that confirms the swivel; elsewhere the fit continues from the
    // trajectory's seed.
    if (
      placed !== null &&
      placed.shortfall <= 0 &&
      !placed.clamped &&
      placed.blocked <= 0
    )
      return {
        pose: placed.pose,
        seed: seedChainTwist(placed.seed, placed.pose, chain.props.chain.lower),
      };

    // Refine a refused placement but keep its prior distal twist as the
    // orientation reference (Tolani, Goswami and Badler 2000, section 3.2.4).
    // When a reachable, clear placement clamps, follow the proximal interval
    // the trajectory fitted to the same bend branch.
    const feasible: IAutoMovieSwivelNear["feasible"] =
      placed?.clamped === true &&
      placed.seed?.branch === prescribed.branch &&
      placed.shortfall === 0 &&
      placed.blocked <= 0
        ? prescribed.feasible
        : undefined;
    const continued: IAutoMovieSwivelNear = {
      swivel: prescribed.swivel,
      branch: prescribed.branch,
      tolerance: prescribed.tolerance,
      ...(prescribed.twist === undefined ? {} : { twist: prescribed.twist }),
      ...(feasible === undefined ? {} : { feasible }),
    };
    const refined: IAutoMovieFitChainToTargetProps = {
      ...chain.props,
      target,
      near: continued,
    };
    return orientChainBend(
      chain,
      refined,
      fitChainBend(refined, chain),
      capture,
    );
  }
  const props: IAutoMovieFitChainToTargetProps =
    near === undefined
      ? {
          ...chain.props,
          target,
          ...(incumbent === undefined ? {} : { incumbent }),
        }
      : { ...chain.props, target, near };
  return orientChainBend(chain, props, fitChainBend(props, chain), capture);
}
