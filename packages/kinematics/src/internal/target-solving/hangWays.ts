import type { IAutoMovieResolvedPose, IAutoMovieResolvedStaging } from "@automovie/interface";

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
  targets: readonly Pick<IPosedTarget, "knot">[],
  plans: readonly IApproachPlan[],
  passed: readonly Pick<IPassedPose, "target" | "pose">[],
): ReadonlyMap<IApproachPlan, IHungWay> {
  const found: Map<IApproachPlan, IHungWay> = new Map();
  for (const plan of plans) {
    const { body, hangs, meets } = plan;
    if (hangs === undefined) continue;
    const see = (pose: IAutoMovieResolvedPose): IAutoMovieResolvedPose.IBody | null =>
      hangOnBearer(staging, passes.sweepTree, pose, body, hangs.on);
    const from: IAutoMovieResolvedPose.IBody | null = see(targets[hangs.from]!.knot.pose);
    const at: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
    for (const { target } of meets) {
      const { pose, before } = targets[target]!.knot;
      const one: IAutoMovieResolvedPose.IBody | null = see(before ?? pose);
      if (one !== null) at.set(target, one);
    }
    const through: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
    for (const [index, { target, pose }] of passed.entries()) {
      const one: IAutoMovieResolvedPose.IBody | null = at.has(target) ? see(pose) : null;
      if (one !== null) through.set(index, one);
    }
    if (from !== null && at.size === meets.length) found.set(plan, { from, at, through });
  }
  return found;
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
