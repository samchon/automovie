import type { IProblem as IHumanArmSeedProblem } from "./IProblem";
import { same } from "./same";

/**
 * Whether hold knot `k` reads what hold knot `j` read: the same base and every
 * arm's same site. A ratio of a grasp's or a rest's depth also changes with
 * the time wherever an arm is off its site, so such a knot is never still.
 */
export function prepareStill(
  problem: IHumanArmSeedProblem,
): (j: number, k: number) => boolean {
  const { bases, arms, ratio }: IHumanArmSeedProblem = problem;
  return (j: number, k: number): boolean =>
    (ratio === undefined ||
      arms.every(
        (arm: IHumanArmSeedProblem["arms"][number]): boolean =>
          arm.sites[k] !== undefined,
      )) &&
    same(bases[j], bases[k]) &&
    arms.every((arm: IHumanArmSeedProblem["arms"][number]): boolean =>
      same(arm.sites[j], arm.sites[k]),
    );
}
