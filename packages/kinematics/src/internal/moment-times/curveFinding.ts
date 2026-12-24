import type { AutoMovieStagingFindingKind, IAutoMovieCompilerRegistry, IAutoMovieResolvedMoment } from "@automovie/interface";

import { timesFinding } from "../path-timing/timesFinding";
import type { ICurveWish } from "./ICurveWish";
import { sayAddress } from "./sayAddress";
import { sayMoment } from "./sayMoment";
import { saySeconds } from "./saySeconds";

/**
 * One finding for a duration whose wish follows a curve and did not come to rest.
 *
 * It names the duration whose begin, or a key of whose curve, moved farthest between the last
 * two rounds, with both seconds.
 *
 * @param before Seconds of the round before the last.
 * @param after Seconds of the last round.
 */
export function curveFinding(
  moments: readonly IAutoMovieResolvedMoment[],
  curves: readonly ICurveWish[],
  before: Float64Array,
  after: Float64Array,
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  const moved = (moment: number): number => Math.abs(after[moment] - before[moment]) || 0;
  let [worst, moment]: [ICurveWish, number] = [curves[0], curves[0].from];
  for (const wish of curves)
    for (const one of [wish.from, ...wish.curve.keys.map(({ moment: key }): number => key)])
      if (moved(one) > moved(moment)) [worst, moment] = [wish, one];
  const { statement, from, to }: ICurveWish = worst;
  const who: string = statement === null ? `the duration from ${sayMoment(moments, from)} to ${sayMoment(moments, to)}` : sayAddress(statement);
  return timesFinding("AutoMovieKinematicsMomentTimes.solve", {
    kind: "undecided",
    value: after[moment],
    expected: "Wanted seconds that come to rest on the curve that states them",
    reason: `The curve of ${who} wants other seconds each time, because ${sayMoment(moments, moment)} moves with them: it was at ${saySeconds(before[moment])} and then at ${saySeconds(after[moment])} when the search ended.`,
    fix: "Let the curve change more slowly, or give its keys at moments that its own passes do not move.",
  });
}
