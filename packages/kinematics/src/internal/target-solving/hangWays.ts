import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import type { IApproachPlan } from "./IApproachPlan";
import type { IPassedPose } from "./IPassedPose";
import type { IPosedTarget } from "./IPosedTarget";
import { hangOnBearer } from "./hangOnBearer";

/**
 * Tell how a body stands in the axes of the link on which it hangs, at each pose of a way that lies in them.
 *
 * The poses are those that are played, with what additions do to the bearer. A plan is left out where one of its poses
 * does not hold both bodies, so its way lies in the world.
 */
export function hangWays(
  { passes, staging }: { readonly passes: Pick<IPasses, "sweepTree">; readonly staging: Pick<IAutoMovieResolvedStaging, "bodies"> },
  targets: readonly Pick<IPosedTarget, "knot" | "second">[],
  plans: readonly IApproachPlan[],
  passed: readonly IPassedPose[],
  passages: ReadonlyMap<string, readonly number[]>,
): IAutoMovieStagingResult<ReadonlyMap<IApproachPlan, IHungWay>> {
  const found: Map<IApproachPlan, IHungWay> = new Map();
  plansLoop: for (const plan of plans) {
    const { body, hangs, meets } = plan;
    if (hangs === undefined) continue;
    const see = (pose: IAutoMovieResolvedPose) =>
      hangOnBearer(staging, passes.sweepTree, pose, body, hangs.on);
    const from = see(targets[hangs.from]!.knot.pose);
    if (!from.success) return from;
    if (from.value === null) continue;
    const at = new Map<number, IAutoMovieResolvedPose.IBody>();
    const through = new Map<number, IAutoMovieResolvedPose.IBody>();
    let begin = plan.start;
    for (const { target, statement } of meets) {
      const { pose, before } = targets[target]!.knot;
      const one = see(before ?? pose);
      if (!one.success) return one;
      if (one.value === null) continue plansLoop;
      at.set(target, one.value);
      // Only passages used by this way can determine its axes.
      for (const index of passages.get(`${target}:${statement}`) ?? []) {
        const pass = passed[index]!;
        if (pass.second <= begin) continue;
        const mid = see(pass.pose);
        if (!mid.success) return mid;
        if (mid.value === null) continue plansLoop;
        through.set(index, mid.value);
      }
      begin = targets[target]!.second;
    }
    found.set(plan, { from: from.value, at, through });
  }
  return { success: true, value: found };
}

/** The body of a plan in the axes of its bearer. */
interface IHungWay {
  /** Where its way begins. */
  readonly from: IAutoMovieResolvedPose.IBody;

  /** At its targets, by their numbers, as the way comes to them. */
  readonly at: ReadonlyMap<number, IAutoMovieResolvedPose.IBody>;

  /** At the poses that its way passes, by their numbers. */
  readonly through: ReadonlyMap<number, IAutoMovieResolvedPose.IBody>;
}
