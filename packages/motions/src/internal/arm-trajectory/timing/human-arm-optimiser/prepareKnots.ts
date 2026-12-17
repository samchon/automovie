import { AutoMovieCoreKeyframeSearch } from "@automovie/core";

import type { IContext as IHumanArmTrajectoryModelContext } from "../../human-arm-trajectory-model/IContext";
import { prepareHumanArmTrajectoryRateProjection } from "../../solver/prepareHumanArmTrajectoryRateProjection";
import type { IHumanArmTrajectoryKnotRates } from "../IHumanArmTrajectoryKnotRates";
import { prepareHumanArmKnotRates } from "../prepareHumanArmKnotRates";
import { prepareHumanArmKnotSpan } from "../prepareHumanArmKnotSpan";
import { prepareHumanArmKnotWeights } from "../prepareHumanArmKnotWeights";
import { prepareReadHumanArmKnots } from "../prepareReadHumanArmKnots";
import { prepareReduceHumanArmKnots } from "../prepareReduceHumanArmKnots";
import type { IKnots as IHumanArmOptimiserKnots } from "./IKnots";
import { prepareLimited } from "./prepareLimited";

/**
 * The knots of a context on a frame grid over the same span.
 */
export function prepareKnots(
  context: IHumanArmTrajectoryModelContext,
  grid: IHumanArmTrajectoryModelContext,
): IHumanArmOptimiserKnots {
  // A grid instant is a knot's own when a knot lies at its time: the grid's
  // times rise, and so do the knots', so each knot's time is met once at or
  // after its place among the grid's.
  const contact: boolean[] = new Array<boolean>(grid.n).fill(false);
  const atOrAfter: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAtOrAfter(
      grid.n,
      (index: number): number => grid.times[index]!,
    );
  for (const time of context.times) {
    const g: number = atOrAfter(time);
    if (grid.times[g] === time) contact[g] = true;
  }
  const span: ReturnType<typeof prepareHumanArmKnotSpan> = prepareHumanArmKnotSpan(
    context.times,
  );
  let start: ReturnType<typeof prepareHumanArmKnotRates> | undefined;
  return {
    span,
    startRates(
      x: Parameters<IHumanArmOptimiserKnots["startRates"]>[0],
    ): IHumanArmTrajectoryKnotRates {
      start ??= prepareHumanArmKnotRates(context.times);
      return start(x);
    },
    limited: prepareLimited(context),
    project: prepareHumanArmTrajectoryRateProjection(context, "owned"),
    contact,
    read: prepareReadHumanArmKnots(context.times, grid.times),
    reduce: prepareReduceHumanArmKnots(
      context,
      grid.times.map(prepareHumanArmKnotWeights(context.times, span)),
    ),
  };
}
