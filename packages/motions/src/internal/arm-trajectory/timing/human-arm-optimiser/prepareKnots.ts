import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import { prepareReadHumanArmKnots } from "../prepareReadHumanArmKnots";
import { prepareReduceHumanArmKnots } from "../prepareReduceHumanArmKnots";
import { prepareHumanArmKnotWeights } from "../prepareHumanArmKnotWeights";

import type { IContext as IHumanArmTrajectoryModelContext } from "../../human-arm-trajectory-model/IContext";
import type { IKnots as IHumanArmOptimiserKnots } from "./IKnots";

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
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      grid.n,
      (index: number): number => grid.times[index]!,
    );
  for (const time of context.times) {
    const g: number = atOrAfter(time);
    if (grid.times[g] === time) contact[g] = true;
  }
  return {
    contact,
    read: prepareReadHumanArmKnots(context.times, grid.times),
    reduce: prepareReduceHumanArmKnots(
      context,
      grid.times.map(prepareHumanArmKnotWeights(context.times)),
    ),
  };
}
