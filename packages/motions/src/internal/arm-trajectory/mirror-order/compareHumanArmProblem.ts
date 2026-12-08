import { compareAbsentFirst } from "../../total-order/compareAbsentFirst";
import { compareLexicographic } from "../../total-order/compareLexicographic";
import type { ISite } from "../human-arm-trajectory-model/ISite";
import type { IHumanArmTrajectoryContextProblem } from "../kinematics/IHumanArmTrajectoryContextProblem";
import type { IProblemArmsItem } from "../solver/IProblemArmsItem";
import { compareHumanArmBase } from "./compareHumanArmBase";
import { compareHumanArmClinical } from "./compareHumanArmClinical";
import { compareHumanArmSite } from "./compareHumanArmSite";

/**
 * Two arms' problems in total order, until two quantities differ: each arm's
 * side in the problems' arm order, the right first, and the number of arms;
 * then each base (`compareHumanArmBase`); then each arm's sites, an absent one
 * first, its rest and its anchor, none first. The order is strict between
 * distinct problems and reverses when the two are exchanged.
 * Parameter a: The first problem.
 * Parameter b: The second problem.
 * Returns: -1 where `a` is first, 1 where `b` is, 0 where every quantity read
 *   is the same.
 */
export function compareHumanArmProblem(
  a: Pick<IHumanArmTrajectoryContextProblem, "arms" | "bases">,
  b: Pick<IHumanArmTrajectoryContextProblem, "arms" | "bases">,
): number {
  const sides: number = compareLexicographic(
    a.arms,
    b.arms,
    (x: IProblemArmsItem, y: IProblemArmsItem): number =>
      x.side === y.side ? 0 : x.side === "right" ? -1 : 1,
  );
  if (sides !== 0) return sides;
  const bases: number = compareLexicographic(
    a.bases,
    b.bases,
    compareHumanArmBase,
  );
  if (bases !== 0) return bases;
  return compareLexicographic(
    a.arms,
    b.arms,
    (x: IProblemArmsItem, y: IProblemArmsItem): number =>
      compareLexicographic(
        x.sites,
        y.sites,
        (p: ISite | undefined, q: ISite | undefined): number =>
          compareAbsentFirst(p, q, compareHumanArmSite),
      ) ||
      compareHumanArmClinical(x.rest, y.rest) ||
      compareAbsentFirst(x.anchor, y.anchor, compareHumanArmClinical),
  );
}
