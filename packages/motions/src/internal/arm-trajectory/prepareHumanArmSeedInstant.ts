import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IContext as IHumanArmTrajectoryModelContext } from "./human-arm-trajectory-model/IContext";
import type { ISite as IHumanArmTrajectoryModelSite } from "./human-arm-trajectory-model/ISite";
import type { IHumanArmTrajectoryContextProblem } from "./kinematics/IHumanArmTrajectoryContextProblem";
import { prepareHumanArmTrajectoryContext } from "./prepareHumanArmTrajectoryContext";

/**
 * A hold instant's still context: the waypoint between its neighbours, read at
 * their times and bases, each arm's sites the problem's own or, for a
 * continuation (`HumanArmSeedContinuation`), each arm's moved site wherever the
 * problem has one.
 * Parameter problem: The problem.
 * Returns: The reader of the still context at the waypoints read, the instant
 * between its neighbours, and each arm's site in place of its own, the problem's
 * when absent.
 */
export function prepareHumanArmSeedInstant(
  problem: IHumanArmTrajectoryContextProblem,
): (
  around: readonly number[],
  moved?: readonly (IHumanArmTrajectoryModelSite | undefined)[],
) => IHumanArmTrajectoryModelContext {
  const context: ReturnType<typeof prepareHumanArmTrajectoryContext> =
    prepareHumanArmTrajectoryContext(
      problem.body,
      problem.arms.map(
        (
          arm: IHumanArmTrajectoryContextProblem["arms"][number],
        ): AutoMovieHumanSide => arm.side,
      ),
    );
  return (
    around: readonly number[],
    moved?: readonly (IHumanArmTrajectoryModelSite | undefined)[],
  ): IHumanArmTrajectoryModelContext =>
    context({
      body: problem.body,
      times: around.map((j: number): number => problem.times[j]!),
      bases: around.map(
        (j: number): IHumanArmTrajectoryContextProblem["bases"][number] =>
          problem.bases[j]!,
      ),
      ...(problem.material === undefined ? {} : { material: problem.material }),
      ...(problem.ratio === undefined ? {} : { ratio: problem.ratio }),
      arms: problem.arms.map(
        (
          arm: IHumanArmTrajectoryContextProblem["arms"][number],
          a: number,
        ): IHumanArmTrajectoryContextProblem["arms"][number] => ({
          side: arm.side,
          rest: arm.rest,
          ...(arm.back === undefined ? {} : { back: arm.back }),
          ...(arm.rests === undefined ? {} : { rests: arm.rests }),
          ...(arm.grasp === undefined ? {} : { grasp: arm.grasp }),
          ...(arm.guess === undefined ? {} : { guess: arm.guess }),
          ...(arm.anchor === undefined ? {} : { anchor: arm.anchor }),
          ...(arm.held === undefined ? {} : { held: arm.held }),
          sites: around.map(
            (
              j: number,
            ): IHumanArmTrajectoryContextProblem["arms"][number]["sites"][number] =>
              moved === undefined || arm.sites[j] === undefined
                ? arm.sites[j]
                : moved[a],
          ),
        }),
      ),
      still: true,
    });
}
