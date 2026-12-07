import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieChainBone,
  IAutoMovieHingedArmSwivel,
  IAutoMovieQuaternion,
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanArmClosedFormAt } from "./IHumanArmClosedFormAt";
import type { IHumanArmClosedFormLimb } from "./IHumanArmClosedFormLimb";
import type { IHumanArmClosedFormPose } from "./IHumanArmClosedFormPose";

/**
 * Prepare a two-bone limb's placement in closed form (Tolani, Goswami and
 * Badler 2000): the hinge angle that brings the chain to the target's distance,
 * the root aimed at the target and turned about the root-to-target line by a
 * swivel, which leaves the end where it is. The root joint's range maps to arcs
 * of the swivel (section 3.2.3), and a key takes the admissible swivel nearest
 * the desired one (section 3.2.4). The chain's geometry and the root's range
 * are prepared here once; a frame of the chain root binds them, and each target
 * is placed with no search.
 *
 * @param limb The chain, its root joint and its hinge limits.
 * @returns The reader of the chain root's frame: its placement there.
 */
export function prepareHumanArmClosedForm(
  limb: IHumanArmClosedFormLimb,
): (root: IAutoMovieChainBone) => IHumanArmClosedFormAt {
  const swivelOf: (
    root: IAutoMovieChainBone,
  ) => IAutoMovieHingedArmSwivel.IPrepared = AutoMovieEngineHingedArmSwivel.prepare(
    limb.chain,
  );
  const feasible: (
    rotation: (swivel: number) => IAutoMovieQuaternion,
  ) => IAutoMovieSwivelArcs.IArc[] | "all" =
    AutoMovieEngineKinematics.prepareHingedSwivelFeasible(limb.root);
  return (root: IAutoMovieChainBone): IHumanArmClosedFormAt => {
    const prepared: IAutoMovieHingedArmSwivel.IPrepared = swivelOf(root);
    const branchOf = (
      target: IAutoMovieVector3,
      branch: number,
    ): IBranch | null => {
      const aimed: IAutoMovieHingedArmSwivel.IPreparedTarget = prepared.target(
        target,
        limb.hinge,
      );
      const stops: IAutoMovieHingedArmSwivel.IStop[] | null = aimed.branches();
      if (stops === null || stops.length === 0) return null;
      const index: number = Math.min(Math.max(0, branch), stops.length - 1);
      const stop: IAutoMovieHingedArmSwivel.IStop = stops[index]!;
      return {
        index,
        shortfall: stop.shortfall,
        posed: aimed.pose(stop.theta),
      };
    };
    const admissibleOf = (posed: IBranch["posed"]): IAutoMovieSwivelArcs.IArc[] | "all" =>
      feasible((swivel: number): IAutoMovieQuaternion => posed(swivel).upper);
    return {
      admissible: (
        target: IAutoMovieVector3,
        branch: number,
      ): IAutoMovieSwivelArcs.IArc[] | "all" => {
        const chosen: IBranch | null = branchOf(target, branch);
        return chosen === null ? [] : admissibleOf(chosen.posed);
      },
      key: (
        target: IAutoMovieVector3,
        branch: number,
        desired: number,
      ): IHumanArmClosedFormPose | null => {
        const chosen: IBranch | null = branchOf(target, branch);
        if (chosen === null) return null;
        const arcs: IAutoMovieSwivelArcs.IArc[] | "all" = admissibleOf(chosen.posed);
        const swivel: number | null =
          arcs === "all"
            ? desired
            : AutoMovieEngineHingedArmSwivel.prepareNearestAdmissible(arcs)(desired);
        return swivel === null ? null : posedAt(chosen, swivel);
      },
      pose: (
        target: IAutoMovieVector3,
        branch: number,
        swivel: number,
      ): IHumanArmClosedFormPose | null => {
        const chosen: IBranch | null = branchOf(target, branch);
        return chosen === null ? null : posedAt(chosen, swivel);
      },
    };
  };
}

/**
 * A target's bend branch: its index, its shortfall and its poser by swivel.
 */
interface IBranch {
  index: number;
  shortfall: number;
  posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult;
}

/**
 * A branch posed at a swivel, degrees.
 */
function posedAt(branch: IBranch, swivel: number): IHumanArmClosedFormPose {
  const { upper, lower }: AutoMovieEngineHingedArmSwivel.IPoseResult =
    branch.posed(swivel);
  return {
    branch: branch.index,
    swivel,
    shortfall: branch.shortfall,
    upper,
    lower,
  };
}
