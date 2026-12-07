import { prepareHumanArmSeedHold } from "../../prepareHumanArmSeedHold";
import { prepareHumanArmSeedInstant } from "../../prepareHumanArmSeedInstant";

import type { IProblem as IHumanArmSeedProblem } from "./IProblem";
import type { IContext as IHumanArmTrajectoryModelContext } from "../../human-arm-trajectory-model/IContext";
import { prepareInner as humanArmTrajectoryModelPrepareInner } from "../../human-arm-trajectory-model/prepareInner";
import type { ISite as IHumanArmTrajectoryModelSite } from "../../human-arm-trajectory-model/ISite";

/**
 * Read the first shared hold's feasibility without solving its trajectory.
 *
 * @param problem The problem.
 * @param context Its context.
 * @returns The reader of the solved pose, or undefined if there is no shared
 *   hold, at a proposed trajectory's coordinates at these knots, by arm.
 * @throws When the first shared hold has no feasible pose.
 */
export function prepareHeld(
  problem: IHumanArmSeedProblem,
  context: IHumanArmTrajectoryModelContext,
): (
  from: readonly (readonly (readonly number[])[])[],
) => number[][] | undefined {
  const inner: ReturnType<typeof humanArmTrajectoryModelPrepareInner> =
    humanArmTrajectoryModelPrepareInner(context);
  let k: number = 1;
  while (
    k < context.n &&
    !(
      inner(k) &&
      context.sites.every(
        (
          sites: readonly (IHumanArmTrajectoryModelSite | undefined)[],
        ): boolean => sites[k] !== undefined,
      )
    )
  )
    ++k;
  if (k === context.n) return (): undefined => undefined;
  const hold: number = k;
  const solve: ReturnType<typeof prepareHumanArmSeedHold> =
    prepareHumanArmSeedHold(
      problem,
      context,
      hold,
      prepareHumanArmSeedInstant(problem),
    );
  return (
    from: readonly (readonly (readonly number[])[])[],
  ): number[][] =>
    solve(
      undefined,
      from.map(
        (arm: readonly (readonly number[])[]): readonly number[] =>
          arm[hold]!,
      ),
    );
}
